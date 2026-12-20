package com.waffleon.tv;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/**
 * Lets phones on the same Wi-Fi act as the describer's word card.
 *
 * The game's page talks to this class as "WafflePhone": start() opens the little web server (PhoneServer.java) and
 * answers with the address for the QR code, push() hands it the game's current state for the phones to show,
 * count() says how many phones are connected. Button presses from a phone come back as window.wo.onPhone({...}).
 *
 * Nothing runs until the player opens the "Phones" screen, and everything is wrapped so that a problem here can
 * only ever mean "no phones", never a crashed game.
 */
public class Phone implements PhoneServer.Host {

    private static final String TAG = "WaffleOn";

    private final Activity activity;
    private final WebView web;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final PhoneServer server = new PhoneServer(this);
    private volatile boolean stopped;
    private byte[] page;

    public Phone(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
    }

    /** Called when the screen goes away: the server stops and no late answer is sent to a dead page. */
    public void stop() {
        stopped = true;
        try {
            server.stop();
        } catch (Exception e) {
            Log.w(TAG, "stopping the phone server: " + e);
        }
    }

    /** Opens the server. Answers {"ok":true,"url":"http://192.168.1.20:8765/?k=1234"} or {"ok":false,"error":"..."}. */
    @JavascriptInterface
    public String start() {
        try {
            String ip = PhoneServer.localAddress();
            if (ip == null) return fail("The TV is not on a Wi-Fi or Ethernet network.");
            int port = server.start();
            if (port < 0) return fail("Could not open a port for the phones.");
            JSONObject o = new JSONObject();
            o.put("ok", true);
            o.put("url", "http://" + ip + ":" + port + "/?k=" + server.key());
            return o.toString();
        } catch (Throwable t) {
            Log.w(TAG, "phone start failed: " + t);
            return fail("The phone connection could not start.");
        }
    }

    private String fail(String message) {
        try {
            JSONObject o = new JSONObject();
            o.put("ok", false);
            o.put("error", message);
            return o.toString();
        } catch (Exception e) {
            return "{\"ok\":false}";
        }
    }

    /** The game's latest state (JSON) for the phones to show. */
    @JavascriptInterface
    public void push(String json) {
        try {
            server.push(json);
        } catch (Throwable t) {
            // phones just won't update
        }
    }

    /** How many phones are connected right now. */
    @JavascriptInterface
    public int count() {
        try {
            return server.count();
        } catch (Throwable t) {
            return 0;
        }
    }

    // ------------------------------------------------------------------ PhoneServer.Host

    @Override
    public byte[] phonePage() {
        if (page != null) return page;
        InputStream in = null;
        try {
            in = activity.getAssets().open("phone/index.html");
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[4096];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            page = out.toByteArray();
            return page;
        } catch (Exception e) {
            Log.w(TAG, "phone page missing: " + e);
            return null;
        } finally {
            try {
                if (in != null) in.close();
            } catch (Exception e) {
                // done
            }
        }
    }

    @Override
    public void onCommand(final String json) {
        main.post(new Runnable() {
            @Override
            public void run() {
                if (stopped || web == null) return;
                // The command goes to the page as a JavaScript *string*, which the page then parses and checks itself.
                // It is never run as code, whatever the phone sent.
                web.evaluateJavascript("try{window.wo&&window.wo.onPhone&&window.wo.onPhone(JSON.parse(" + literal(json) + "))}catch(e){}", null);
            }
        });
    }

    /** A double-quoted JavaScript string holding exactly this text. */
    static String literal(String s) {
        StringBuilder b = new StringBuilder(s.length() + 16);
        b.append('"');
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '"' || c == '\\') b.append('\\').append(c);
            else if (c < 0x20 || c == 0x2028 || c == 0x2029 || c == 0x7f) b.append(String.format("\\u%04x", (int) c));
            else b.append(c);
        }
        return b.append('"').toString();
    }
}
