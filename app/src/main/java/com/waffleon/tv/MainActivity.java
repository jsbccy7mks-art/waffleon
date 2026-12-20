package com.waffleon.tv;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * Waffle On for Android TV.
 *
 * The app is a thin shell: it shows the game's web page (everything under assets/web) in a WebView.
 * The whole game, music included, lives in the web files. The shell adds two things: the updater (Updater.java),
 * which the menu calls to fetch new versions from GitHub, and the phone connection (Phone.java), which lets phones
 * on the same Wi-Fi show the describer's word.
 */
public class MainActivity extends Activity {

    private static final String TAG = "WaffleOn";
    private static final String START_URL = "file:///android_asset/web/index.html";

    private WebView webView;
    private Updater updater;
    private Phone phone;
    private boolean destroyed;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        webView = new WebView(this);
        webView.setBackgroundColor(0xFF2B1408);
        webView.setLayoutParams(new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        webView.setFocusable(true);
        webView.setFocusableInTouchMode(true);
        configure(webView);
        updater = new Updater(this, webView);
        webView.addJavascriptInterface(updater, "WaffleNative");
        phone = new Phone(this, webView);
        webView.addJavascriptInterface(phone, "WafflePhone");
        setContentView(webView);
        webView.requestFocus();
        goImmersive();

        webView.loadUrl(START_URL);
    }

    private void configure(WebView w) {
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);                // remembers the settings and which words were already used
        s.setMediaPlaybackRequiresUserGesture(false); // lets the game make sounds without a tap
        s.setAllowFileAccess(false);                  // the app's own assets (file:///android_asset) still load
        s.setAllowContentAccess(false);
        s.setTextZoom(100);                           // the TV's font size setting must not change the layout
        w.setOverScrollMode(View.OVER_SCROLL_NEVER);
        w.setVerticalScrollBarEnabled(false);
        w.setHorizontalScrollBarEnabled(false);

        w.setWebViewClient(new WebViewClient() {
            private boolean mine(String url) {
                return url != null && url.startsWith("file:///android_asset/");
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !mine(request.getUrl().toString()); // never wander off to another site
            }

            @SuppressWarnings("deprecation")
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return !mine(url);
            }

            @android.annotation.TargetApi(Build.VERSION_CODES.O)
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                // The WebView's own process died (usually out of memory). Start the game again
                // instead of crashing.
                Log.w(TAG, "WebView render process gone, restarting");
                if (!destroyed) recreate();
                return true;
            }
        });

        w.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                Log.d(TAG, m.message() + " (" + m.sourceId() + ":" + m.lineNumber() + ")");
                return true;
            }
        });
    }

    /** The remote's BACK button: let the game handle it first (menus, "stop the game?"), and leave the app only if it says no. */
    @Override
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        webView.evaluateJavascript(
                "(function(){try{return !!(window.wo&&window.wo.onBack&&window.wo.onBack());}catch(e){return false;}})()",
                new ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String value) {
                        if (!"true".equals(value)) finish();
                    }
                });
    }

    private void goImmersive() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            goImmersive();
            if (webView != null) webView.requestFocus();
        }
    }

    // Leaving the app (Home button, another app) must also stop the music and the timers.
    @Override
    protected void onPause() {
        if (webView != null) {
            webView.onPause();
            webView.pauseTimers();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
            webView.resumeTimers();
        }
    }

    @Override
    protected void onDestroy() {
        destroyed = true;
        if (updater != null) updater.stop();
        if (phone != null) phone.stop();
        if (webView != null) {
            ViewGroup parent = (ViewGroup) webView.getParent();
            if (parent != null) parent.removeView(webView);
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
