package com.waffleon.tv;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import androidx.core.content.FileProvider;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Updating Waffle On from inside the app.
 *
 * The game's menu (JavaScript) talks to this class as "WaffleNative": check(), download(), install().
 * Every answer goes back to the page as window.wo.onUpdate({state: ...}).
 *
 * Each build is published as a GitHub release "v1.0.N" with WaffleOn.apk attached, and N is also the app's
 * version code, so "newer" just means a bigger N. Android only installs the update over the old app because
 * every build is signed with the same permanent key (see the README).
 */
public class Updater {

    private static final String TAG = "WaffleOn";
    private static final String REPO = "jsbccy7mks-art/waffleon";
    private static final String APK_NAME = "WaffleOn.apk";
    private static final String UA = "WaffleOn-TV-updater";

    private final Activity activity;
    private final WebView web;
    private final Handler main = new Handler(Looper.getMainLooper());
    private volatile boolean busy;
    private volatile boolean stopped;
    private volatile File apk;
    private volatile String apkUrl;
    private volatile long apkSize;
    private volatile int newBuild;
    private volatile String newName = "";
    private volatile String notes = "";

    public Updater(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
    }

    /** Called when the screen goes away, so no late answer is sent to a dead page. */
    public void stop() {
        stopped = true;
    }

    /** The installed version, so the menu can show it. */
    @JavascriptInterface
    public String version() {
        try {
            JSONObject o = new JSONObject();
            o.put("name", versionName());
            o.put("code", versionCode());
            return o.toString();
        } catch (Exception e) {
            return "{}";
        }
    }

    /** Asks GitHub for the newest release. Answers: checking, then none, available or error. */
    @JavascriptInterface
    public void check() {
        if (busy) return;
        busy = true;
        send("{\"state\":\"checking\"}");
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    checkNow();
                } catch (Exception e) {
                    Log.w(TAG, "update check failed", e);
                    sendError("Couldn't reach GitHub. Check the TV's internet and try again.");
                } finally {
                    busy = false;
                }
            }
        }, "wo-update-check").start();
    }

    /** Downloads the update found by check(). Answers: downloading (with pct), then ready or error. */
    @JavascriptInterface
    public void download() {
        if (busy || apkUrl == null) return;
        busy = true;
        send("{\"state\":\"downloading\",\"pct\":0}");
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    downloadNow();
                } catch (Exception e) {
                    Log.w(TAG, "update download failed", e);
                    sendError("The download didn't finish. Try again.");
                } finally {
                    busy = false;
                }
            }
        }, "wo-update-download").start();
    }

    /** Hands the downloaded APK to Android's installer, which asks the person to confirm. */
    @JavascriptInterface
    public void install() {
        main.post(new Runnable() {
            @Override
            public void run() {
                installNow();
            }
        });
    }

    // ------------------------------------------------------------------ the work

    private void checkNow() throws Exception {
        HttpURLConnection c = open("https://api.github.com/repos/" + REPO + "/releases/latest");
        c.setRequestProperty("Accept", "application/vnd.github+json");
        int code = c.getResponseCode();
        if (code == 404) {
            send("{\"state\":\"none\"}");
            return;
        }
        if (code != 200) throw new Exception("GitHub answered " + code);
        JSONObject json = new JSONObject(readAll(c.getInputStream()));
        String tag = json.optString("tag_name", "");
        int dot = tag.lastIndexOf('.');
        int build = 0;
        try {
            build = Integer.parseInt(tag.substring(dot + 1));
        } catch (Exception e) {
            // not one of our releases: treated as "nothing newer"
        }
        String url = null;
        long size = 0;
        JSONArray assets = json.optJSONArray("assets");
        if (assets != null) {
            for (int i = 0; i < assets.length(); i++) {
                JSONObject a = assets.getJSONObject(i);
                if (APK_NAME.equals(a.optString("name"))) {
                    url = a.optString("browser_download_url");
                    size = a.optLong("size");
                }
            }
        }
        if (build <= versionCode() || url == null || url.length() == 0) {
            send("{\"state\":\"none\"}");
            return;
        }
        apkUrl = url;
        apkSize = size;
        newBuild = build;
        newName = tag.startsWith("v") ? tag.substring(1) : tag;
        notes = json.optString("body", "");
        apk = null;
        JSONObject o = new JSONObject();
        o.put("state", "available");
        o.put("version", newName);
        o.put("notes", notes);
        o.put("size", size);
        send(o.toString());
    }

    private void downloadNow() throws Exception {
        File dir = new File(activity.getCacheDir(), "updates");
        dir.mkdirs();
        File[] old = dir.listFiles();
        if (old != null) for (File f : old) f.delete();
        File target = new File(dir, "WaffleOn-" + newBuild + ".apk");

        HttpURLConnection c = open(apkUrl);   // GitHub redirects this to its file servers; Java follows
        int code = c.getResponseCode();
        if (code != 200) throw new Exception("Download answered " + code);
        long total = c.getContentLength();
        if (total <= 0) total = apkSize;
        InputStream in = c.getInputStream();
        OutputStream out = new FileOutputStream(target);
        try {
            byte[] buf = new byte[64 * 1024];
            long done = 0;
            int lastPct = -1;
            int n;
            while ((n = in.read(buf)) > 0) {
                out.write(buf, 0, n);
                done += n;
                if (total > 0) {
                    int pct = (int) (done * 100 / total);
                    if (pct != lastPct) {
                        lastPct = pct;
                        send("{\"state\":\"downloading\",\"pct\":" + pct + "}");
                    }
                }
            }
        } finally {
            out.close();
            in.close();
        }
        if (target.length() < 50 * 1024) {
            target.delete();
            throw new Exception("Download too small");
        }
        apk = target;
        send("{\"state\":\"ready\"}");
    }

    private void installNow() {
        File f = apk;
        if (f == null || !f.exists()) {
            sendError("The update file is missing. Download it again.");
            return;
        }
        String pkg = activity.getPackageName();
        if (Build.VERSION.SDK_INT >= 26 && !activity.getPackageManager().canRequestPackageInstalls()) {
            // First time only: the TV must allow this app to install apps. Open that settings page.
            try {
                activity.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + pkg))
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            } catch (ActivityNotFoundException e) {
                Log.w(TAG, "no unknown-sources settings page", e);
            }
            send("{\"state\":\"permission\"}");
            return;
        }
        try {
            Uri uri = FileProvider.getUriForFile(activity, pkg + ".updates", f);
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(uri, "application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            activity.startActivity(i);
            send("{\"state\":\"installing\"}");
        } catch (Exception e) {
            Log.w(TAG, "install failed", e);
            sendError("This TV wouldn't open the installer.");
        }
    }

    // ------------------------------------------------------------------ small helpers

    private HttpURLConnection open(String address) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(address).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setInstanceFollowRedirects(true);
        c.setRequestProperty("User-Agent", UA);
        return c;
    }

    private static String readAll(InputStream in) throws Exception {
        java.io.ByteArrayOutputStream bytes = new java.io.ByteArrayOutputStream();   // decoded once at the end, so a letter is never cut in half
        byte[] buf = new byte[8192];
        int n;
        try {
            while ((n = in.read(buf)) > 0) bytes.write(buf, 0, n);
        } finally {
            in.close();
        }
        return bytes.toString("UTF-8");
    }

    @SuppressWarnings("deprecation")
    private int versionCode() {
        try {
            PackageInfo p = activity.getPackageManager().getPackageInfo(activity.getPackageName(), 0);
            return p.versionCode;
        } catch (Exception e) {
            return 0;
        }
    }

    private String versionName() {
        try {
            PackageInfo p = activity.getPackageManager().getPackageInfo(activity.getPackageName(), 0);
            return p.versionName == null ? "" : p.versionName;
        } catch (Exception e) {
            return "";
        }
    }

    private void sendError(String message) {
        try {
            JSONObject o = new JSONObject();
            o.put("state", "error");
            o.put("message", message);
            send(o.toString());
        } catch (Exception e) {
            send("{\"state\":\"error\"}");
        }
    }

    /** Sends one status to the page. Must run on the main thread, so it hops over. */
    private void send(final String json) {
        main.post(new Runnable() {
            @Override
            public void run() {
                if (stopped || web == null) return;
                // U+2028 and U+2029 are legal in JSON but end a line in older JavaScript, so they are escaped.
                String safe = json.replace(String.valueOf((char) 0x2028), "\\u2028").replace(String.valueOf((char) 0x2029), "\\u2029");
                web.evaluateJavascript("window.wo&&window.wo.onUpdate&&window.wo.onUpdate(" + safe + ")", null);
            }
        });
    }
}
