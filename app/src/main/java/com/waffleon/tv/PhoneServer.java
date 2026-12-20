package com.waffleon.tv;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.Inet4Address;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.Charset;
import java.security.SecureRandom;
import java.util.Enumeration;
import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.SynchronousQueue;
import java.util.concurrent.ThreadFactory;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

/**
 * A very small web server so phones on the same Wi-Fi can be the describer's word card.
 *
 * It has no Android parts, so it can be tested on a normal computer. Three things are served:
 *   GET  /?k=KEY            the phone page
 *   GET  /s?k=KEY&id=ID&v=N the game's latest state as JSON. If v is the version the phone already has, the answer
 *                           waits (up to a few seconds) for something new, so the phone hears about changes at once.
 *   POST /c?k=KEY&id=ID     a button press from the phone; it is handed to the game, and the answer is the new state.
 * Every request needs the 4-digit key from the QR code, so a stranger on the same network can't just wander in.
 */
public class PhoneServer {

    /** What the server needs from the app. */
    public interface Host {
        /** The phone page as bytes, or null if it can't be read. */
        byte[] phonePage();

        /** A command from a phone, exactly as sent (JSON). The game checks it before doing anything. */
        void onCommand(String json);
    }

    private static final Charset UTF8 = Charset.forName("UTF-8");
    private static final int FIRST_PORT = 8765;
    private static final int LAST_PORT = 8775;
    private static final int MAX_BODY = 4096;
    private static final int MAX_STATE = 16 * 1024;
    private static final long LONG_POLL_MS = 2500;
    private static final long COMMAND_WAIT_MS = 400;
    private static final long PHONE_FRESH_MS = 6000;

    private final Host host;
    private final String key;
    private final Object lock = new Object();
    private final Map<String, Long> seen = new ConcurrentHashMap<String, Long>();
    private ServerSocket server;
    private ThreadPoolExecutor pool;
    private volatile boolean running;
    private volatile int port = -1;
    private String state = "{}";
    private long version = 1;

    public PhoneServer(Host host) {
        this.host = host;
        this.key = String.valueOf(1000 + new SecureRandom().nextInt(9000));
    }

    public String key() { return key; }

    public int port() { return port; }

    public boolean isRunning() { return running; }

    /** Starts listening on the first free port from 8765. Returns the port, or -1 if none could be opened. */
    public synchronized int start() {
        if (running) return port;
        for (int p = FIRST_PORT; p <= LAST_PORT; p++) {
            try {
                ServerSocket s = new ServerSocket(p, 20);
                s.setReuseAddress(true);
                server = s;
                port = p;
                break;
            } catch (IOException e) {
                // that port is taken: try the next
            }
        }
        if (server == null) return -1;
        pool = new ThreadPoolExecutor(1, 16, 20, TimeUnit.SECONDS, new SynchronousQueue<Runnable>(), new ThreadFactory() {
            @Override
            public Thread newThread(Runnable r) {
                Thread t = new Thread(r, "phone-http");
                t.setDaemon(true);
                return t;
            }
        });
        running = true;
        Thread acceptor = new Thread(new Runnable() {
            @Override
            public void run() {
                acceptLoop();
            }
        }, "phone-accept");
        acceptor.setDaemon(true);
        acceptor.start();
        return port;
    }

    public synchronized void stop() {
        running = false;
        try {
            if (server != null) server.close();
        } catch (IOException e) {
            // closing anyway
        }
        server = null;
        if (pool != null) pool.shutdownNow();
        pool = null;
        port = -1;
        synchronized (lock) {
            lock.notifyAll();
        }
    }

    /** The game's newest state (JSON). Phones waiting for news are woken up. */
    public void push(String json) {
        if (json == null || json.length() > MAX_STATE) return;
        synchronized (lock) {
            if (json.equals(state)) return;
            state = json;
            version++;
            lock.notifyAll();
        }
    }

    /** How many different phones have talked to the server in the last few seconds. */
    public int count() {
        long now = System.currentTimeMillis();
        int n = 0;
        Iterator<Map.Entry<String, Long>> it = seen.entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<String, Long> e = it.next();
            if (now - e.getValue() <= PHONE_FRESH_MS) n++;
            else it.remove();
        }
        return n;
    }

    /** The TV's address on the home network, like 192.168.1.20, or null if it isn't on one. */
    public static String localAddress() {
        String fallback = null;
        try {
            Enumeration<NetworkInterface> nets = NetworkInterface.getNetworkInterfaces();
            while (nets != null && nets.hasMoreElements()) {
                NetworkInterface n = nets.nextElement();
                if (!n.isUp() || n.isLoopback() || n.isVirtual()) continue;
                Enumeration<InetAddress> addrs = n.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress a = addrs.nextElement();
                    if (!(a instanceof Inet4Address) || a.isLoopbackAddress() || a.isLinkLocalAddress()) continue;
                    if (a.isSiteLocalAddress()) return a.getHostAddress();
                    if (fallback == null) fallback = a.getHostAddress();
                }
            }
        } catch (Exception e) {
            // no network information: report none
        }
        return fallback;
    }

    // ------------------------------------------------------------------ requests

    private void acceptLoop() {
        while (running) {
            final Socket c;
            try {
                c = server.accept();
            } catch (Exception e) {
                if (!running) return;
                continue;
            }
            try {
                pool.execute(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            handle(c);
                        } catch (Exception e) {
                            // one bad request must never take the server down
                        } finally {
                            try {
                                c.close();
                            } catch (IOException e) {
                                // done
                            }
                        }
                    }
                });
            } catch (Exception e) {
                try {
                    c.close();
                } catch (IOException e2) {
                    // too busy: the phone will try again
                }
            }
        }
    }

    private static String readLine(InputStream in) throws IOException {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        int c;
        while ((c = in.read()) >= 0) {
            if (c == '\n') break;
            if (c != '\r') b.write(c);
            if (b.size() > 8192) throw new IOException("line too long");
        }
        if (c < 0 && b.size() == 0) return null;
        return new String(b.toByteArray(), UTF8);
    }

    private static String param(String query, String name) {
        if (query == null) return null;
        String[] parts = query.split("&");
        for (int i = 0; i < parts.length; i++) {
            int eq = parts[i].indexOf('=');
            if (eq > 0 && parts[i].substring(0, eq).equals(name)) return parts[i].substring(eq + 1);
        }
        return null;
    }

    private static String cleanId(String id) {
        if (id == null || id.length() == 0 || id.length() > 24) return null;
        for (int i = 0; i < id.length(); i++) {
            char c = id.charAt(i);
            if (!((c >= '0' && c <= '9') || (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z'))) return null;
        }
        return id;
    }

    private void handle(Socket sock) throws IOException {
        sock.setSoTimeout(5000);
        InputStream in = sock.getInputStream();
        OutputStream out = sock.getOutputStream();
        String line = readLine(in);
        if (line == null) return;
        String[] rl = line.split(" ");
        if (rl.length < 2) { reply(out, 400, "text/plain", "Bad request".getBytes(UTF8)); return; }
        String method = rl[0], target = rl[1];
        int contentLength = 0;
        String h;
        int headers = 0;
        while ((h = readLine(in)) != null && h.length() > 0) {
            if (++headers > 60) { reply(out, 431, "text/plain", "Too many headers".getBytes(UTF8)); return; }
            int colon = h.indexOf(':');
            if (colon > 0 && h.substring(0, colon).trim().equalsIgnoreCase("content-length")) {
                try {
                    contentLength = Integer.parseInt(h.substring(colon + 1).trim());
                } catch (NumberFormatException e) {
                    contentLength = -1;
                }
            }
        }
        String path = target, query = null;
        int q = target.indexOf('?');
        if (q >= 0) { path = target.substring(0, q); query = target.substring(q + 1); }

        if (!key.equals(param(query, "k"))) {
            reply(out, 403, "text/plain", "Scan the code on the TV again.".getBytes(UTF8));
            return;
        }
        String id = cleanId(param(query, "id"));
        if (id != null) seen.put(id, Long.valueOf(System.currentTimeMillis()));

        if ("GET".equals(method) && (path.equals("/") || path.equals("/index.html"))) {
            byte[] page = host.phonePage();
            if (page == null) reply(out, 500, "text/plain", "The phone page is missing.".getBytes(UTF8));
            else reply(out, 200, "text/html; charset=utf-8", page);
        } else if ("GET".equals(method) && path.equals("/s")) {
            long have = -1;
            try {
                have = Long.parseLong(param(query, "v"));
            } catch (Exception e) {
                // no version: answer straight away
            }
            reply(out, 200, "application/json; charset=utf-8", waitForState(have, LONG_POLL_MS).getBytes(UTF8));
            if (id != null) seen.put(id, Long.valueOf(System.currentTimeMillis()));
        } else if ("POST".equals(method) && path.equals("/c")) {
            if (contentLength < 2 || contentLength > MAX_BODY) { reply(out, 400, "text/plain", "Bad size".getBytes(UTF8)); return; }
            byte[] body = new byte[contentLength];
            int got = 0;
            while (got < contentLength) {
                int n = in.read(body, got, contentLength - got);
                if (n < 0) break;
                got += n;
            }
            if (got != contentLength) { reply(out, 400, "text/plain", "Short body".getBytes(UTF8)); return; }
            String json = new String(body, UTF8).trim();
            if (!json.startsWith("{") || !json.endsWith("}")) { reply(out, 400, "text/plain", "Not a command".getBytes(UTF8)); return; }
            long before;
            synchronized (lock) {
                before = version;
            }
            host.onCommand(json);
            reply(out, 200, "application/json; charset=utf-8", waitForState(before, COMMAND_WAIT_MS).getBytes(UTF8));
        } else {
            reply(out, 404, "text/plain", "Not found".getBytes(UTF8));
        }
    }

    /** {"v":N,"s":STATE}. If the caller already has version N, waits up to waitMs for something newer. */
    private String waitForState(long have, long waitMs) {
        synchronized (lock) {
            long end = System.currentTimeMillis() + waitMs;
            while (running && version == have) {
                long left = end - System.currentTimeMillis();
                if (left <= 0) break;
                try {
                    lock.wait(left);
                } catch (InterruptedException e) {
                    break;
                }
            }
            return "{\"v\":" + version + ",\"s\":" + state + "}";
        }
    }

    private static void reply(OutputStream out, int status, String type, byte[] body) throws IOException {
        String text = status == 200 ? "OK" : (status == 403 ? "Forbidden" : (status == 404 ? "Not Found" : "Error"));
        String head = "HTTP/1.1 " + status + " " + text + "\r\n"
                + "Content-Type: " + type + "\r\n"
                + "Content-Length: " + body.length + "\r\n"
                + "Cache-Control: no-store\r\n"
                + "X-Content-Type-Options: nosniff\r\n"
                + "Connection: close\r\n\r\n";
        out.write(head.getBytes(UTF8));
        out.write(body);
        out.flush();
    }
}
