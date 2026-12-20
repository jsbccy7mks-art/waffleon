// Tests the phone web server on a normal computer (it has no Android parts):
//   javac -d /tmp/pt app/src/main/java/com/waffleon/tv/PhoneServer.java tests/PhoneServerTest.java && java -cp /tmp/pt PhoneServerTest
import com.waffleon.tv.PhoneServer;
import java.io.*;
import java.net.*;
import java.util.*;
import java.util.concurrent.*;

public class PhoneServerTest {
    static int fails = 0;
    static void check(boolean c, String what) { System.out.println((c ? "PASS " : "FAIL ") + what); if (!c) fails++; }

    static String[] http(int port, String method, String path, String body) throws Exception {
        Socket s = new Socket("127.0.0.1", port);
        s.setSoTimeout(6000);
        OutputStream o = s.getOutputStream();
        String req = method + " " + path + " HTTP/1.1\r\nHost: x\r\n" + (body != null ? "Content-Length: " + body.getBytes("UTF-8").length + "\r\n" : "") + "\r\n" + (body != null ? body : "");
        o.write(req.getBytes("UTF-8")); o.flush();
        ByteArrayOutputStream b = new ByteArrayOutputStream(); InputStream in = s.getInputStream(); int c;
        while ((c = in.read()) >= 0) b.write(c);
        s.close();
        String all = new String(b.toByteArray(), "UTF-8");
        int i = all.indexOf("\r\n\r\n");
        return new String[] { all.substring(0, all.indexOf("\r\n")), i >= 0 ? all.substring(i + 4) : "" };
    }

    public static void main(String[] a) throws Exception {
        final List<String> cmds = Collections.synchronizedList(new ArrayList<String>());
        final PhoneServer[] ps = new PhoneServer[1];
        ps[0] = new PhoneServer(new PhoneServer.Host() {
            public byte[] phonePage() { return "<html>PHONE</html>".getBytes(); }
            public void onCommand(String json) { cmds.add(json); ps[0].push("{\"got\":" + cmds.size() + "}"); }
        });
        int port = ps[0].start();
        check(port >= 8765 && port <= 8775, "starts on a port from 8765: " + port);
        String k = ps[0].key();
        check(k.matches("[1-9][0-9]{3}"), "the key is four digits: " + k);
        PhoneServer second = new PhoneServer(new PhoneServer.Host() { public byte[] phonePage() { return null; } public void onCommand(String j) {} });
        int p2 = second.start();
        check(p2 == port + 1, "a second server takes the next port (" + p2 + ")");
        second.stop();

        String[] r = http(port, "GET", "/?k=" + k, null);
        check(r[0].contains("200") && r[1].contains("PHONE"), "serves the phone page with the right key");
        r = http(port, "GET", "/?k=0000", null);
        check(r[0].contains("403") && !r[1].contains("PHONE"), "refuses a wrong key");
        r = http(port, "GET", "/", null);
        check(r[0].contains("403"), "refuses no key");
        r = http(port, "GET", "/s?k=" + k + "&id=abc123", null);
        check(r[0].contains("200") && r[1].equals("{\"v\":1,\"s\":{}}"), "state starts empty: " + r[1]);
        ps[0].push("{\"sc\":\"menu\"}");
        r = http(port, "GET", "/s?k=" + k + "&id=abc123", null);
        check(r[1].equals("{\"v\":2,\"s\":{\"sc\":\"menu\"}}"), "pushing a state bumps the version: " + r[1]);
        ps[0].push("{\"sc\":\"menu\"}");
        r = http(port, "GET", "/s?k=" + k + "&id=abc123", null);
        check(r[1].startsWith("{\"v\":2"), "pushing the same state again changes nothing");

        long t0 = System.currentTimeMillis();
        r = http(port, "GET", "/s?k=" + k + "&id=abc123&v=2", null);
        long dt = System.currentTimeMillis() - t0;
        check(dt >= 2000 && dt < 5000 && r[1].startsWith("{\"v\":2"), "a phone that is up to date waits a few seconds (" + dt + " ms)");

        final String[][] late = new String[1][];
        Thread waiter = new Thread(new Runnable() { public void run() { try { late[0] = http(ps[0].port(), "GET", "/s?k=" + ps[0].key() + "&id=abc123&v=2", null); } catch (Exception e) { late[0] = new String[] { "ERR " + e, "" }; } } });
        t0 = System.currentTimeMillis();
        waiter.start();
        Thread.sleep(300);
        ps[0].push("{\"sc\":\"turn\"}");
        waiter.join(4000);
        dt = System.currentTimeMillis() - t0;
        check(late[0] != null && late[0][1].equals("{\"v\":3,\"s\":{\"sc\":\"turn\"}}") && dt < 2000, "a waiting phone is told the moment the state changes (" + dt + " ms): " + (late[0] == null ? null : late[0][1]));

        t0 = System.currentTimeMillis();
        r = http(port, "POST", "/c?k=" + k + "&id=abc123", "{\"c\":\"got\",\"ws\":1}");
        dt = System.currentTimeMillis() - t0;
        check(r[0].contains("200") && cmds.size() == 1 && cmds.get(0).equals("{\"c\":\"got\",\"ws\":1}"), "a command reaches the game");
        check(r[1].equals("{\"v\":4,\"s\":{\"got\":1}}") && dt < 1500, "and the answer already has the new state (" + dt + " ms): " + r[1]);
        r = http(port, "POST", "/c?k=nope", "{\"c\":\"got\"}");
        check(r[0].contains("403") && cmds.size() == 1, "a command with a wrong key is dropped");
        r = http(port, "POST", "/c?k=" + k, "hello");
        check(r[0].contains("400") && cmds.size() == 1, "a body that is not JSON is dropped");
        StringBuilder big = new StringBuilder("{\"x\":\""); for (int i = 0; i < 5000; i++) big.append('a'); big.append("\"}");
        r = http(port, "POST", "/c?k=" + k, big.toString());
        check(r[0].contains("400") && cmds.size() == 1, "a huge body is dropped");
        r = http(port, "POST", "/c?k=" + k, "{\"n\":\"caf\u00e9 \u2028 \\\"x\\\"\"}");
        check(r[0].contains("200") && cmds.get(1).contains("caf\u00e9"), "unicode text arrives intact");
        r = http(port, "GET", "/nothing?k=" + k, null);
        check(r[0].contains("404"), "unknown addresses are 404");

        check(ps[0].count() == 1, "one phone has been seen: " + ps[0].count());
        http(port, "GET", "/s?k=" + k + "&id=other9", null);
        check(ps[0].count() == 2, "a second phone makes two: " + ps[0].count());
        http(port, "GET", "/s?k=" + k + "&id=bad%20id", null);
        check(ps[0].count() == 2, "odd ids are ignored");

        // garbage and half-open connections must not hurt it
        Socket junk = new Socket("127.0.0.1", port); junk.getOutputStream().write("\u0000\u0001garbage".getBytes("ISO-8859-1")); junk.close();
        Socket half = new Socket("127.0.0.1", port); half.getOutputStream().write("GET /s?k=".getBytes()); half.close();
        r = http(port, "GET", "/?k=" + k, null);
        check(r[0].contains("200"), "still works after junk connections");

        // many phones at once
        ExecutorService ex = Executors.newFixedThreadPool(8);
        List<Future<String[]>> fs = new ArrayList<Future<String[]>>();
        for (int i = 0; i < 20; i++) { final int n = i; fs.add(ex.submit(new Callable<String[]>() { public String[] call() throws Exception { return http(ps[0].port(), "GET", "/?k=" + ps[0].key() + "&id=p" + n, null); } })); }
        int good = 0; for (Future<String[]> f : fs) { try { if (f.get()[0].contains("200")) good++; } catch (Exception e) { } }
        ex.shutdown();
        check(good >= 18, "20 phones at once: " + good + " answered");

        String ip = PhoneServer.localAddress();
        System.out.println("INFO local address: " + ip);
        ps[0].stop();
        boolean refused = false;
        for (int i = 0; i < 30 && !refused; i++) {            // the close can take a moment to finish
            try { new Socket("127.0.0.1", port).close(); Thread.sleep(50); } catch (IOException e) { refused = true; }
        }
        check(refused, "after stop() the port is closed");
        System.out.println(fails == 0 ? "ALL OK" : fails + " FAILED");
        System.exit(fails == 0 ? 0 : 1);
    }
}
