package com.retinax.browser.mobile;

import android.app.DownloadManager;
import android.content.Context;
import android.content.pm.PackageInfo;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.URLUtil;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import com.getcapacitor.BridgeActivity;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

public class MainActivity extends BridgeActivity {
    private static final String MOBILE_UA =
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
    private static final String DESKTOP_UA =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

    private static final Set<String> TRACKER_HOSTS = new HashSet<>(Arrays.asList(
        "doubleclick.net", "googlesyndication.com", "googleadservices.com", "google-analytics.com",
        "googletagmanager.com", "connect.facebook.net", "adservice.google.com", "ads.youtube.com",
        "taboola.com", "outbrain.com", "scorecardresearch.com", "quantserve.com", "criteo.com",
        "pubmatic.com", "rubiconproject.com", "openx.net", "adnxs.com", "adsrvr.org"
    ));

    private WebView pageWebView;
    private boolean adGhostEnabled = true;
    private boolean ytAdBlockEnabled = true;
    private boolean trackerBlocking = true;
    private boolean reducePrivacyForSite = false;
    private String hiddenSelectorsJson = "[]";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        WebView chromeWebView = getBridge().getWebView();
        chromeWebView.addJavascriptInterface(new DotNativeBridge(), "DotAndroidBridge");

        pageWebView = new WebView(this);
        pageWebView.setBackgroundColor(Color.WHITE);
        pageWebView.setVisibility(View.GONE);

        WebSettings ws = pageWebView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setLoadsImagesAutomatically(true);
        ws.setMediaPlaybackRequiresUserGesture(false);
        ws.setBuiltInZoomControls(true);
        ws.setDisplayZoomControls(false);
        ws.setUseWideViewPort(true);
        ws.setLoadWithOverviewMode(true);
        ws.setSupportZoom(true);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        ws.setUserAgentString(MOBILE_UA);

        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(pageWebView, true);

        pageWebView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.startsWith("http://") || url.startsWith("https://")) {
                    return false; // Load directly inside our in-app browser
                }
                return true;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (!reducePrivacyForSite && (trackerBlocking || adGhostEnabled)) {
                    String host = request.getUrl().getHost();
                    if (host != null) {
                        String lower = host.toLowerCase();
                        for (String blocked : TRACKER_HOSTS) {
                            if (lower.equals(blocked) || lower.endsWith("." + blocked)) {
                                return new WebResourceResponse(
                                    "text/plain",
                                    "utf-8",
                                    new ByteArrayInputStream(new byte[0])
                                );
                            }
                        }
                    }
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                super.onPageStarted(view, url, favicon);
                emitPageEvent("started", url, view.getTitle(), view.canGoBack(), view.canGoForward());
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                applyHiddenCssAndAdGhost();
                emitPageEvent("finished", url, view.getTitle(), view.canGoBack(), view.canGoForward());
            }
        });

        pageWebView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onReceivedTitle(WebView view, String title) {
                super.onReceivedTitle(view, title);
                emitPageEvent("title", view.getUrl(), title, view.canGoBack(), view.canGoForward());
            }
        });

        pageWebView.setDownloadListener(new DownloadListener() {
            @Override
            public void onDownloadStart(String url, String userAgent, String contentDisposition, String mimeType, long contentLength) {
                String filename = URLUtil.guessFileName(url, contentDisposition, mimeType);
                try {
                    DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
                    req.setMimeType(mimeType);
                    req.addRequestHeader("User-Agent", userAgent);
                    req.setDescription("Downloading with .BROWSER");
                    req.setTitle(filename);
                    req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                    req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, filename);
                    DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
                    if (dm != null) dm.enqueue(req);
                } catch (Exception ignored) {
                }
                runOnUiThread(() -> {
                    String safeName = JSONObject.quote(filename);
                    String safeUrl = JSONObject.quote(url);
                    getBridge().getWebView().evaluateJavascript(
                        "window.__onAndroidDownload && window.__onAndroidDownload(" + safeName + "," + safeUrl + ");",
                        null
                    );
                });
            }
        });

        ViewGroup parent = (ViewGroup) chromeWebView.getParent();
        if (parent != null) {
            ViewGroup.MarginLayoutParams lp = new ViewGroup.MarginLayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            );
            parent.addView(pageWebView, lp);
        }
    }

    private void emitPageEvent(String type, String url, String title, boolean canGoBack, boolean canGoForward) {
        runOnUiThread(() -> {
            try {
                JSONObject obj = new JSONObject();
                obj.put("type", type);
                obj.put("url", url != null ? url : "");
                obj.put("title", title != null ? title : "");
                obj.put("canGoBack", canGoBack);
                obj.put("canGoForward", canGoForward);
                getBridge().getWebView().evaluateJavascript(
                    "window.__onAndroidPageEvent && window.__onAndroidPageEvent(" + obj.toString() + ");",
                    null
                );
            } catch (Exception ignored) {
            }
        });
    }

    private void applyHiddenCssAndAdGhost() {
        if (pageWebView == null) return;
        try {
            JSONArray arr = new JSONArray(hiddenSelectorsJson);
            StringBuilder css = new StringBuilder();
            if (!reducePrivacyForSite && adGhostEnabled) {
                css.append("[id*='ad_'],[class*='ad-banner'],.adsbygoogle,ytd-ad-slot-renderer{display:none!important;}");
            }
            for (int i = 0; i < arr.length(); i++) {
                String sel = arr.optString(i, "");
                if (!sel.isEmpty()) {
                    css.append(sel).append("{display:none!important;visibility:hidden!important;}");
                }
            }
            if (css.length() > 0) {
                String js = "(() => { let s=document.getElementById('__dot_mob_css'); if(!s){s=document.createElement('style');s.id='__dot_mob_css';document.head.appendChild(s);} s.textContent=" + JSONObject.quote(css.toString()) + "; })();";
                pageWebView.evaluateJavascript(js, null);
            }
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onBackPressed() {
        if (pageWebView != null && pageWebView.getVisibility() == View.VISIBLE && pageWebView.canGoBack()) {
            pageWebView.goBack();
            return;
        }
        super.onBackPressed();
    }

    public class DotNativeBridge {
        @JavascriptInterface
        public void loadUrl(String url) {
            runOnUiThread(() -> {
                if (pageWebView != null && url != null && !url.equals(pageWebView.getUrl())) {
                    pageWebView.loadUrl(url);
                }
            });
        }

        @JavascriptInterface
        public void reload() {
            runOnUiThread(() -> {
                if (pageWebView != null) pageWebView.reload();
            });
        }

        @JavascriptInterface
        public void goBack() {
            runOnUiThread(() -> {
                if (pageWebView != null && pageWebView.canGoBack()) pageWebView.goBack();
            });
        }

        @JavascriptInterface
        public void goForward() {
            runOnUiThread(() -> {
                if (pageWebView != null && pageWebView.canGoForward()) pageWebView.goForward();
            });
        }

        @JavascriptInterface
        public void setVisible(boolean visible, int topCssPx, int bottomCssPx) {
            runOnUiThread(() -> {
                if (pageWebView == null) return;
                if (!visible) {
                    pageWebView.setVisibility(View.GONE);
                    return;
                }
                float density = getResources().getDisplayMetrics().density;
                ViewGroup.MarginLayoutParams lp = (ViewGroup.MarginLayoutParams) pageWebView.getLayoutParams();
                lp.topMargin = Math.round(topCssPx * density);
                lp.bottomMargin = Math.round(bottomCssPx * density);
                pageWebView.setLayoutParams(lp);
                pageWebView.setVisibility(View.VISIBLE);
            });
        }

        @JavascriptInterface
        public void setDesktopMode(boolean desktop) {
            runOnUiThread(() -> {
                if (pageWebView == null) return;
                pageWebView.getSettings().setUserAgentString(desktop ? DESKTOP_UA : MOBILE_UA);
                pageWebView.reload();
            });
        }

        @JavascriptInterface
        public void setZoom(int percent) {
            runOnUiThread(() -> {
                if (pageWebView != null) pageWebView.getSettings().setTextZoom(percent);
            });
        }

        @JavascriptInterface
        public void setPrivacySettings(boolean adGhost, boolean ytAdBlock, boolean trackerBlock, boolean reducePrivacy) {
            adGhostEnabled = adGhost;
            ytAdBlockEnabled = ytAdBlock;
            trackerBlocking = trackerBlock;
            reducePrivacyForSite = reducePrivacy;
            runOnUiThread(() -> applyHiddenCssAndAdGhost());
        }

        @JavascriptInterface
        public void setHiddenSelectors(String selectorsJson) {
            hiddenSelectorsJson = selectorsJson != null ? selectorsJson : "[]";
            runOnUiThread(() -> applyHiddenCssAndAdGhost());
        }

        @JavascriptInterface
        public void findOnPage(String query) {
            runOnUiThread(() -> {
                if (pageWebView == null) return;
                if (query == null || query.trim().isEmpty()) {
                    pageWebView.clearMatches();
                } else {
                    pageWebView.findAllAsync(query);
                }
            });
        }

        @JavascriptInterface
        public void findNext(boolean forward) {
            runOnUiThread(() -> {
                if (pageWebView != null) pageWebView.findNext(forward);
            });
        }

        @JavascriptInterface
        public String getChromiumVersion() {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    PackageInfo pkg = WebView.getCurrentWebViewPackage();
                    return pkg != null && pkg.versionName != null ? pkg.versionName : "Android System WebView";
                }
                return "Android System WebView";
            } catch (Throwable e) {
                return "Android System WebView";
            }
        }
    }
}
