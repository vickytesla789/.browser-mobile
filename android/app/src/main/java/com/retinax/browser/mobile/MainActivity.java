package com.retinax.browser.mobile;

import android.app.DownloadManager;
import android.app.KeyguardManager;
import android.app.PictureInPictureParams;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.Environment;
import android.provider.Settings;
import android.util.Rational;
import android.view.MotionEvent;
import android.view.WindowManager;
import androidx.activity.OnBackPressedCallback;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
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
import android.widget.Magnifier;

import com.getcapacitor.BridgeActivity;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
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
        "imasdk.googleapis.com", "taboola.com", "outbrain.com", "scorecardresearch.com",
        "quantserve.com", "criteo.com", "pubmatic.com", "rubiconproject.com", "openx.net",
        "adnxs.com", "adsrvr.org", "amazon-adsystem.com", "moatads.com", "media.net",
        "mgid.com", "revcontent.com", "propellerads.com", "popads.net", "popcash.net",
        "exoclick.com", "adsterra.com", "ads.twitter.com", "analytics.tiktok.com",
        "pixel.facebook.com", "bat.bing.com", "adroll.com", "bidswitch.net",
        "casalemedia.com", "indexww.com", "lijit.com", "sharethrough.com", "smartadserver.com",
        "spotxchange.com", "yieldmo.com", "33across.com", "zemanta.com", "adform.net",
        "hotjar.com", "clarity.ms", "mixpanel.com", "segment.io", "amplitude.com"
    ));

    private static boolean isAdOrTrackerUrl(String urlStr, String host, boolean blockYt) {
        if (host != null) {
            String lower = host.toLowerCase();
            if (lower.startsWith("adservice.google.")) return true;
            for (String blocked : TRACKER_HOSTS) {
                if (lower.equals(blocked) || lower.endsWith("." + blocked)) {
                    return true;
                }
            }
        }
        if (urlStr != null) {
            String u = urlStr.toLowerCase();
            if (u.contains("/pagead/") || u.contains("/ptracking") || u.contains("/api/stats/ads") ||
                u.contains("/adserver") || u.contains("/prebid") || u.contains("/popunder")) {
                return true;
            }
            if (blockYt && (u.contains("/youtubei/v1/player/ad_break") || u.contains("/get_midroll_info") ||
                u.contains("&oad=") || u.contains("?oad=") || u.contains("ad_type="))) {
                return true;
            }
        }
        return false;
    }

    private WebView pageWebView;
    private File pendingUpdateApkFile;
    private Magnifier selectionMagnifier;
    private boolean hasActiveTextSelection = false;
    private boolean adGhostEnabled = true;
    private boolean ytAdBlockEnabled = true;
    private boolean trackerBlocking = true;
    private boolean reducePrivacyForSite = false;
    private boolean backgroundMediaEnabled = true;
    private boolean pipEnabled = true;
    private volatile boolean hasPlayingVideo = false;
    private volatile boolean inPipMode = false;
    private int lastTopCssPx = 0;
    private int lastBottomCssPx = 0;
    private boolean privacyLockRequired = false;
    private boolean isAuthenticatingBiometric = false;
    private boolean edgeSwipeBackEnabled = true;
    private float edgeSwipeStartX = 0f;
    private float edgeSwipeStartY = 0f;
    private boolean edgeSwipeTracking = false;
    private OnBackPressedCallback backPressedCallback;
    private static final int REQ_DEVICE_CREDENTIAL = 9102;
    private String hiddenSelectorsJson = "[]";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        WebView chromeWebView = getBridge().getWebView();
        chromeWebView.addJavascriptInterface(new DotNativeBridge(), "DotAndroidBridge");

        pageWebView = new WebView(this) {
            @Override
            protected void onWindowVisibilityChanged(int visibility) {
                if (visibility != View.VISIBLE && backgroundMediaEnabled) {
                    super.onWindowVisibilityChanged(View.VISIBLE);
                    return;
                }
                super.onWindowVisibilityChanged(visibility);
            }

            @Override
            protected void onVisibilityChanged(View changedView, int visibility) {
                if (visibility != View.VISIBLE && backgroundMediaEnabled) {
                    super.onVisibilityChanged(changedView, View.VISIBLE);
                    return;
                }
                super.onVisibilityChanged(changedView, visibility);
            }
        };
        pageWebView.setBackgroundColor(Color.BLACK);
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
                if (!reducePrivacyForSite && (trackerBlocking || adGhostEnabled || ytAdBlockEnabled)) {
                    String urlStr = request.getUrl().toString();
                    String host = request.getUrl().getHost();
                    if (isAdOrTrackerUrl(urlStr, host, ytAdBlockEnabled)) {
                        return new WebResourceResponse(
                            "text/plain",
                            "utf-8",
                            new ByteArrayInputStream(new byte[0])
                        );
                    }
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public void doUpdateVisitedHistory(WebView view, String url, boolean isReload) {
                super.doUpdateVisitedHistory(view, url, isReload);
                applyHiddenCssAndAdGhost();
                emitPageEvent("navigated", url, view.getTitle(), view.canGoBack(), view.canGoForward());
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

            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                super.onProgressChanged(view, newProgress);
                runOnUiThread(() -> getBridge().getWebView().evaluateJavascript(
                    "window.__onAndroidLoadProgress && window.__onAndroidLoadProgress(" + newProgress + ");",
                    null
                ));
            }
        });

        pageWebView.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public void onSelectionChanged(String kind, String text, String mediaUrl) {
                hasActiveTextSelection = text != null && !text.trim().isEmpty();
                runOnUiThread(() -> {
                    try {
                        JSONObject obj = new JSONObject();
                        obj.put("kind", kind != null ? kind : "text");
                        obj.put("text", text != null ? text : "");
                        obj.put("mediaUrl", mediaUrl != null ? mediaUrl : "");
                        getBridge().getWebView().evaluateJavascript(
                            "window.__onAndroidSelection && window.__onAndroidSelection(" + obj.toString() + ");",
                            null
                        );
                    } catch (Exception ignored) {
                    }
                });
            }
        }, "DotPageSel");

        pageWebView.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public void onVideoPlayingChanged(boolean playing) {
                hasPlayingVideo = playing;
            }
        }, "DotMediaBridge");

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            try {
                selectionMagnifier = new Magnifier(pageWebView);
            } catch (Throwable ignored) {
                selectionMagnifier = null;
            }
        }

        pageWebView.setOnTouchListener((v, event) -> {
            float density = getResources().getDisplayMetrics().density;
            int action = event.getActionMasked();

            if (selectionMagnifier != null && hasActiveTextSelection && Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                if (action == MotionEvent.ACTION_MOVE || action == MotionEvent.ACTION_DOWN) {
                    selectionMagnifier.show(event.getX(), Math.max(0f, event.getY() - 60f));
                } else if (action == MotionEvent.ACTION_UP || action == MotionEvent.ACTION_CANCEL) {
                    selectionMagnifier.dismiss();
                }
            } else if (selectionMagnifier != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                selectionMagnifier.dismiss();
            }

            if (edgeSwipeBackEnabled && !hasActiveTextSelection) {
                if (action == MotionEvent.ACTION_DOWN && event.getX() <= 32f * density) {
                    edgeSwipeTracking = true;
                    edgeSwipeStartX = event.getX();
                    edgeSwipeStartY = event.getY();
                } else if (action == MotionEvent.ACTION_UP && edgeSwipeTracking) {
                    edgeSwipeTracking = false;
                    float dx = event.getX() - edgeSwipeStartX;
                    float dy = Math.abs(event.getY() - edgeSwipeStartY);
                    if (dx > 68f * density && dy < 56f * density) {
                        if (pageWebView != null && pageWebView.canGoBack()) {
                            pageWebView.goBack();
                        } else {
                            getBridge().getWebView().evaluateJavascript(
                                "window.__handleAndroidBack && window.__handleAndroidBack();",
                                null
                            );
                        }
                        return true;
                    }
                } else if (action == MotionEvent.ACTION_CANCEL) {
                    edgeSwipeTracking = false;
                }
            }
            return false;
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

        backPressedCallback = new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (pageWebView != null && pageWebView.getVisibility() == View.VISIBLE && pageWebView.canGoBack()) {
                    pageWebView.goBack();
                    return;
                }
                getBridge().getWebView().evaluateJavascript(
                    "(function(){ return Boolean(window.__handleAndroidBack && window.__handleAndroidBack()); })()",
                    val -> {
                        if ("true".equals(val)) return;
                        runOnUiThread(() -> moveTaskToBack(true));
                    }
                );
            }
        };
        getOnBackPressedDispatcher().addCallback(this, backPressedCallback);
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
                css.append("[id*='google_ads'],[id*='ad-slot'],[id*='ad_slot'],[class*='ad-banner'],[class*='ad_banner'],[data-ad-slot],[aria-label='Advertisement'],ins.adsbygoogle,iframe[src*='doubleclick'],iframe[src*='googlesyndication'],iframe[src*='adservice']{display:none!important;visibility:hidden!important;}");
            }
            if (!reducePrivacyForSite && ytAdBlockEnabled) {
                css.append("ytd-ad-slot-renderer,ytd-banner-promo-renderer,ytd-display-ad-renderer,ytm-promoted-sparkles-web-renderer,ytm-promoted-sparkles-text-search-renderer,ytm-companion-ad-renderer,ytm-statement-banner-renderer,#player-ads,.ytp-ad-module,.ytp-ad-overlay-container,.ytp-ad-player-overlay,.ytp-ad-skip-button-container,.ytp-ad-text,.ytp-ad-preview-container{display:none!important;visibility:hidden!important;}");
            }
            for (int i = 0; i < arr.length(); i++) {
                String sel = arr.optString(i, "");
                if (!sel.isEmpty()) {
                    css.append(sel).append("{display:none!important;visibility:hidden!important;}");
                }
            }
            if (css.length() > 0) {
                String js = "(() => { let s=document.getElementById('__dot_mob_css'); if(!s){s=document.createElement('style');s.id='__dot_mob_css';(document.head||document.documentElement).appendChild(s);} s.textContent=" + JSONObject.quote(css.toString()) + "; })();";
                pageWebView.evaluateJavascript(js, null);
            }
            if (!reducePrivacyForSite && ytAdBlockEnabled) {
                String ytJs = "(() => { if(window.__dotYtAdGuard) return; const host=location.hostname; if(!host.includes('youtube.com') && !host.includes('youtu.be')) return; window.__dotYtAdGuard = setInterval(() => { try { const player=document.querySelector('.html5-video-player'); const video=document.querySelector('video'); if(player && (player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting'))) { if(video && isFinite(video.duration) && video.duration > 0) { video.muted=true; video.currentTime = video.duration; } const skip=document.querySelector('.ytp-ad-skip-button,.ytp-skip-ad-button,.ytp-ad-skip-button-modern'); if(skip) skip.click(); } } catch(e){} }, 350); })();";
                pageWebView.evaluateJavascript(ytJs, null);
            }
            String selJs = "(() => { if(window.__dotSelBound) return; window.__dotSelBound=true; " +
                "document.addEventListener('selectionchange', () => { try { const s=(window.getSelection()||'').toString().trim(); window.DotPageSel && window.DotPageSel.onSelectionChanged('text', s, ''); } catch(e){} }); " +
                "document.addEventListener('contextmenu', (e) => { try { const t=e.target; if(!t) return; if(t.tagName==='IMG' && t.src){ window.DotPageSel && window.DotPageSel.onSelectionChanged('image', t.alt||t.src, t.src); } else { const s=(window.getSelection()||'').toString().trim(); if(!s && t.innerText){ window.DotPageSel && window.DotPageSel.onSelectionChanged('element', t.innerText.trim().slice(0, 300), t.closest('a')?.href||''); } } } catch(e){} }, true); " +
                "})();";
            pageWebView.evaluateJavascript(selJs, null);

            String mediaJs = "(() => { window.__dotBgMediaEnabled = " + (backgroundMediaEnabled ? "true" : "false") + "; " +
                "if(window.__dotMediaBound) return; window.__dotMediaBound=true; " +
                "try { Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.__dotBgMediaEnabled ? false : Document.prototype.__lookupGetter__('hidden')?.call(document) ?? false }); } catch(e){} " +
                "try { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => window.__dotBgMediaEnabled ? 'visible' : 'visible' }); } catch(e){} " +
                "const sync=()=>{ try { const els=[...document.querySelectorAll('video,audio')]; const playing=els.some(m=>!m.paused && !m.ended && m.readyState>0); window.DotMediaBridge && window.DotMediaBridge.onVideoPlayingChanged(playing); } catch(e){} }; " +
                "['play','playing','pause','ended','loadeddata','timeupdate'].forEach(ev=>document.addEventListener(ev, ()=>{ sync(); }, true)); " +
                "setInterval(sync, 1200); " +
                "const keepAlive=(e)=>{ if(!window.__dotBgMediaEnabled) return; const els=[...document.querySelectorAll('video,audio')]; const playingEls=els.filter(m=>!m.paused && !m.ended); if(playingEls.length){ e.stopImmediatePropagation(); const t=Date.now(); const retry=()=>{ if(!window.__dotBgMediaEnabled) return; playingEls.forEach(m=>{ try{ if(m.paused && !m.ended) m.play().catch(()=>{}); }catch(_){} }); if(Date.now()-t<1600) setTimeout(retry, 200); }; setTimeout(retry, 80); } }; " +
                "document.addEventListener('visibilitychange', keepAlive, true); " +
                "document.addEventListener('webkitvisibilitychange', keepAlive, true); " +
                "window.addEventListener('blur', keepAlive, true); " +
                "window.addEventListener('pagehide', keepAlive, true); " +
                "})();";
            pageWebView.evaluateJavascript(mediaJs, null);
        } catch (Exception ignored) {
        }
    }

    private void requestMediaAudioFocus() {
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am == null) return;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                AudioFocusRequest req = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                    .setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MOVIE)
                        .build())
                    .build();
                am.requestAudioFocus(req);
            } else {
                am.requestAudioFocus(null, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN);
            }
        } catch (Throwable ignored) {
        }
    }

    private void startBackgroundMediaService() {
        try {
            Intent svc = new Intent(this, MediaPlaybackService.class);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(svc);
            } else {
                startService(svc);
            }
        } catch (Throwable ignored) {
        }
    }

    private void stopBackgroundMediaService() {
        try {
            stopService(new Intent(this, MediaPlaybackService.class));
        } catch (Throwable ignored) {
        }
    }

    private void keepPageWebViewAlive() {
        if (!backgroundMediaEnabled || pageWebView == null) return;
        pageWebView.onResume();
        pageWebView.resumeTimers();
        String resumeMediaJs = "(() => { if(!window.__dotBgMediaEnabled) return; document.querySelectorAll('video,audio').forEach(m=>{ try{ if(m.dataset && m.dataset.dotWasPlaying==='1' && m.paused && !m.ended){ m.play().catch(()=>{}); } }catch(e){} }); })();";
        pageWebView.evaluateJavascript(resumeMediaJs, null);
        pageWebView.postDelayed(() -> {
            if (backgroundMediaEnabled && pageWebView != null) {
                pageWebView.onResume();
                pageWebView.resumeTimers();
            }
        }, 160);
        pageWebView.postDelayed(() -> {
            if (backgroundMediaEnabled && pageWebView != null) {
                pageWebView.onResume();
                pageWebView.resumeTimers();
            }
        }, 450);
    }

    @Override
    public void onResume() {
        super.onResume();
        stopBackgroundMediaService();
    }

    @Override
    public void onPause() {
        if (backgroundMediaEnabled && pageWebView != null) {
            pageWebView.evaluateJavascript(
                "document.querySelectorAll('video,audio').forEach(m=>{ if(m.dataset) m.dataset.dotWasPlaying = (!m.paused && !m.ended) ? '1' : '0'; });",
                null
            );
        }
        super.onPause();
        boolean inPip = inPipMode || (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N && isInPictureInPictureMode());
        if (backgroundMediaEnabled) {
            keepPageWebViewAlive();
            if (hasPlayingVideo) {
                requestMediaAudioFocus();
                startBackgroundMediaService();
            }
        }
        if (privacyLockRequired && !isAuthenticatingBiometric) {
            if (pageWebView != null && !inPip && !backgroundMediaEnabled) {
                pageWebView.setVisibility(View.GONE);
            } else if (!inPip) {
                WebView chromeWebView = getBridge().getWebView();
                if (chromeWebView != null) chromeWebView.bringToFront();
            }
            if (!inPip) {
                getBridge().getWebView().evaluateJavascript(
                    "window.__onAndroidAppMinimized && window.__onAndroidAppMinimized();",
                    null
                );
            }
        }
    }

    @Override
    public void onStop() {
        super.onStop();
        if (backgroundMediaEnabled) {
            keepPageWebViewAlive();
            if (hasPlayingVideo) {
                requestMediaAudioFocus();
                startBackgroundMediaService();
            }
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (!hasFocus && backgroundMediaEnabled) {
            keepPageWebViewAlive();
        }
    }

    @Override
    protected void onUserLeaveHint() {
        super.onUserLeaveHint();
        String currentUrl = pageWebView != null ? pageWebView.getUrl() : null;
        boolean hasPage = currentUrl != null && !currentUrl.isEmpty() && !currentUrl.equals("about:blank");
        if (pipEnabled && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && pageWebView != null && hasPage && hasPlayingVideo) {
            try {
                // Clear FLAG_SECURE & hide chrome BEFORE entering PiP so PiP renders video instead of a white box
                getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
                inPipMode = true;
                WebView chromeWebView = getBridge().getWebView();
                if (chromeWebView != null) chromeWebView.setVisibility(View.GONE);
                ViewGroup.MarginLayoutParams lp = (ViewGroup.MarginLayoutParams) pageWebView.getLayoutParams();
                lp.topMargin = 0;
                lp.bottomMargin = 0;
                pageWebView.setLayoutParams(lp);
                pageWebView.setVisibility(View.VISIBLE);
                pageWebView.bringToFront();
                keepPageWebViewAlive();
                PictureInPictureParams params = new PictureInPictureParams.Builder()
                    .setAspectRatio(new Rational(16, 9))
                    .build();
                enterPictureInPictureMode(params);
                return;
            } catch (Throwable ignored) {
                inPipMode = false;
            }
        }
        if (privacyLockRequired && !isAuthenticatingBiometric) {
            if (pageWebView != null && !backgroundMediaEnabled) {
                pageWebView.setVisibility(View.GONE);
            } else {
                WebView chromeWebView = getBridge().getWebView();
                if (chromeWebView != null) chromeWebView.bringToFront();
            }
            getBridge().getWebView().evaluateJavascript(
                "window.__onAndroidAppMinimized && window.__onAndroidAppMinimized();",
                null
            );
        }
    }

    @Override
    public void onPictureInPictureModeChanged(boolean isInPictureInPictureMode, Configuration newConfig) {
        super.onPictureInPictureModeChanged(isInPictureInPictureMode, newConfig);
        inPipMode = isInPictureInPictureMode;
        runOnUiThread(() -> {
            WebView chromeWebView = getBridge().getWebView();
            if (isInPictureInPictureMode) {
                getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
                if (chromeWebView != null) chromeWebView.setVisibility(View.GONE);
                if (pageWebView != null) {
                    ViewGroup.MarginLayoutParams lp = (ViewGroup.MarginLayoutParams) pageWebView.getLayoutParams();
                    lp.topMargin = 0;
                    lp.bottomMargin = 0;
                    pageWebView.setLayoutParams(lp);
                    pageWebView.setVisibility(View.VISIBLE);
                    pageWebView.bringToFront();
                    keepPageWebViewAlive();
                }
            } else {
                if (privacyLockRequired) {
                    getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
                }
                if (chromeWebView != null) chromeWebView.setVisibility(View.VISIBLE);
                if (pageWebView != null) {
                    float density = getResources().getDisplayMetrics().density;
                    ViewGroup.MarginLayoutParams lp = (ViewGroup.MarginLayoutParams) pageWebView.getLayoutParams();
                    lp.topMargin = Math.round(lastTopCssPx * density);
                    lp.bottomMargin = Math.round(lastBottomCssPx * density);
                    pageWebView.setLayoutParams(lp);
                }
                if (privacyLockRequired && !isAuthenticatingBiometric && chromeWebView != null) {
                    chromeWebView.bringToFront();
                    chromeWebView.evaluateJavascript(
                        "window.__onAndroidAppMinimized && window.__onAndroidAppMinimized();",
                        null
                    );
                }
            }
            if (chromeWebView != null) {
                chromeWebView.evaluateJavascript(
                    "window.__onAndroidPiPChanged && window.__onAndroidPiPChanged(" + (isInPictureInPictureMode ? "true" : "false") + ");",
                    null
                );
            }
        });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_DEVICE_CREDENTIAL) {
            boolean ok = resultCode == RESULT_OK;
            String err = ok ? "" : "Device verification cancelled.";
            emitBiometricResult(ok, err);
        }
    }

    private void emitBiometricResult(boolean success, String errorMessage) {
        isAuthenticatingBiometric = false;
        runOnUiThread(() -> {
            String safeErr = JSONObject.quote(errorMessage != null ? errorMessage : "");
            getBridge().getWebView().evaluateJavascript(
                "window.__onAndroidBiometricResult && window.__onAndroidBiometricResult(" + (success ? "true" : "false") + "," + safeErr + ");",
                null
            );
        });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (backPressedCallback != null && backPressedCallback.isEnabled()) {
            backPressedCallback.handleOnBackPressed();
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
            lastTopCssPx = topCssPx;
            lastBottomCssPx = bottomCssPx;
            runOnUiThread(() -> {
                if (pageWebView == null) return;
                WebView chromeWebView = getBridge().getWebView();
                if (inPipMode) {
                    pageWebView.setVisibility(View.VISIBLE);
                    pageWebView.bringToFront();
                    return;
                }
                if (!visible) {
                    if (backgroundMediaEnabled) {
                        // Keep pageWebView VISIBLE underneath chromeWebView so media never pauses
                        pageWebView.setVisibility(View.VISIBLE);
                        if (chromeWebView != null) chromeWebView.bringToFront();
                    } else {
                        pageWebView.setVisibility(View.GONE);
                    }
                    return;
                }
                float density = getResources().getDisplayMetrics().density;
                ViewGroup.MarginLayoutParams lp = (ViewGroup.MarginLayoutParams) pageWebView.getLayoutParams();
                lp.topMargin = Math.round(topCssPx * density);
                lp.bottomMargin = Math.round(bottomCssPx * density);
                pageWebView.setLayoutParams(lp);
                pageWebView.setVisibility(View.VISIBLE);
                pageWebView.bringToFront();
            });
        }

        @JavascriptInterface
        public void setDesktopMode(boolean desktop, String targetUrl) {
            runOnUiThread(() -> {
                if (pageWebView == null) return;
                pageWebView.getSettings().setUserAgentString(desktop ? DESKTOP_UA : MOBILE_UA);
                if (targetUrl != null && !targetUrl.isEmpty()) {
                    pageWebView.loadUrl(targetUrl);
                } else {
                    pageWebView.reload();
                }
            });
        }

        @JavascriptInterface
        public void fetchSuggestions(String query) {
            if (query == null || query.trim().isEmpty()) return;
            new Thread(() -> {
                try {
                    String encoded = URLEncoder.encode(query.trim(), "UTF-8");
                    URL url = new URL("https://suggestqueries.google.com/complete/search?client=firefox&q=" + encoded);
                    HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                    conn.setConnectTimeout(3000);
                    conn.setReadTimeout(3000);
                    conn.setRequestProperty("User-Agent", MOBILE_UA);
                    BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream()));
                    StringBuilder sb = new StringBuilder();
                    String line;
                    while ((line = reader.readLine()) != null) sb.append(line);
                    reader.close();
                    JSONArray root = new JSONArray(sb.toString());
                    JSONArray list = root.optJSONArray(1);
                    String safeQuery = JSONObject.quote(query.trim());
                    String safeArr = list != null ? list.toString() : "[]";
                    runOnUiThread(() -> getBridge().getWebView().evaluateJavascript(
                        "window.__onAndroidSuggestions && window.__onAndroidSuggestions(" + safeQuery + "," + safeArr + ");",
                        null
                    ));
                } catch (Throwable ignored) {
                }
            }).start();
        }

        @JavascriptInterface
        public void clearBrowsingData(boolean clearCookies, boolean clearCache) {
            runOnUiThread(() -> {
                try {
                    if (clearCookies) {
                        CookieManager.getInstance().removeAllCookies(null);
                        CookieManager.getInstance().flush();
                    }
                    if (clearCache && pageWebView != null) {
                        pageWebView.clearCache(true);
                        pageWebView.clearHistory();
                    }
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public void clearGhostData() {
            runOnUiThread(() -> {
                if (pageWebView != null) {
                    pageWebView.clearHistory();
                    pageWebView.clearCache(true);
                }
            });
        }

        @JavascriptInterface
        public void startHideDistractions() {
            runOnUiThread(() -> {
                if (pageWebView == null) return;
                String js = "(() => { if(window.__dotZapCancel) window.__dotZapCancel(); " +
                    "let st=document.getElementById('__dot_zap_st'); if(!st){st=document.createElement('style');st.id='__dot_zap_st';st.textContent='.__dot_zap_h{outline:2px dashed #0a84ff!important;background:rgba(10,132,255,0.12)!important;}';(document.head||document.documentElement).appendChild(st);} " +
                    "const bar=document.createElement('div'); bar.id='__dot_zap_bar'; Object.assign(bar.style,{position:'fixed',top:'10px',left:'50%',transform:'translateX(-50%)',zIndex:'2147483647',padding:'6px 10px 6px 14px',borderRadius:'999px',background:'rgba(18,22,34,0.95)',color:'#fff',fontSize:'12px',fontFamily:'sans-serif',display:'flex',alignItems:'center',gap:'8px',boxShadow:'0 8px 24px rgba(0,0,0,0.4)',border:'1px solid rgba(255,255,255,0.22)'}); " +
                    "const lbl=document.createElement('span'); lbl.textContent='Tap items to hide (0)'; " +
                    "const done=document.createElement('button'); done.textContent='\\u2713 Done'; Object.assign(done.style,{border:'none',borderRadius:'999px',padding:'4px 10px',background:'#0a84ff',color:'#fff',fontWeight:'700',fontSize:'11.5px'}); " +
                    "const cancel=document.createElement('button'); cancel.textContent='\\u2715 Cancel'; Object.assign(cancel.style,{border:'1px solid rgba(255,255,255,0.25)',borderRadius:'999px',padding:'4px 10px',background:'transparent',color:'#ff6961',fontWeight:'600',fontSize:'11.5px'}); " +
                    "bar.appendChild(lbl); bar.appendChild(done); bar.appendChild(cancel); document.body.appendChild(bar); " +
                    "const pending=[]; const mkSel=(el)=>{ if(!el||el.nodeType!==1)return ''; if(el.id&&/^[A-Za-z][\\w-]*$/.test(el.id))return '#'+CSS.escape(el.id); const p=[]; let c=el; while(c&&c.nodeType===1&&c!==document.body&&c!==document.documentElement){ let s=c.tagName.toLowerCase(); const sib=c.parentElement?Array.from(c.parentElement.children).filter(x=>x.tagName===c.tagName):[]; if(sib.length>1)s+=':nth-of-type('+(sib.indexOf(c)+1)+')'; p.unshift(s); c=c.parentElement; } return p.join(' > '); }; " +
                    "const onTap=(e)=>{ const t=e.target; if(bar.contains(t))return; e.preventDefault(); e.stopPropagation(); if(!t||t===document.body||t===document.documentElement)return; const sel=mkSel(t); const pd=t.style.getPropertyValue('display'); t.style.setProperty('display','none','important'); if(sel){pending.push({el:t,sel,pd}); lbl.textContent='Tap items to hide ('+pending.length+')';} }; " +
                    "const cleanup=()=>{ document.removeEventListener('click',onTap,true); bar.remove(); st.remove(); delete window.__dotZapCancel; }; " +
                    "const doCancel=()=>{ for(const i of pending){ if(i.pd)i.el.style.setProperty('display',i.pd); else i.el.style.removeProperty('display'); } cleanup(); }; " +
                    "const doDone=()=>{ const sels=pending.map(i=>i.sel); cleanup(); window.__dotPendingZap=sels; }; " +
                    "done.onclick=(e)=>{e.stopPropagation();doDone();}; cancel.onclick=(e)=>{e.stopPropagation();doCancel();}; window.__dotZapCancel=doCancel; " +
                    "document.addEventListener('click',onTap,true); })();";
                pageWebView.evaluateJavascript(js, null);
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
        public void copyToClipboard(String text) {
            runOnUiThread(() -> {
                try {
                    ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                    if (cm != null && text != null) {
                        cm.setPrimaryClip(ClipData.newPlainText(".BROWSER", text));
                    }
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public void shareContent(String title, String text) {
            runOnUiThread(() -> {
                try {
                    Intent sendIntent = new Intent(Intent.ACTION_SEND);
                    sendIntent.setType("text/plain");
                    if (title != null && !title.isEmpty()) sendIntent.putExtra(Intent.EXTRA_SUBJECT, title);
                    sendIntent.putExtra(Intent.EXTRA_TEXT, text != null ? text : "");
                    startActivity(Intent.createChooser(sendIntent, "Share via"));
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public void clearSelection() {
            hasActiveTextSelection = false;
            runOnUiThread(() -> {
                if (selectionMagnifier != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    selectionMagnifier.dismiss();
                }
                if (pageWebView != null) {
                    pageWebView.evaluateJavascript("window.getSelection && window.getSelection().removeAllRanges();", null);
                }
            });
        }

        @JavascriptInterface
        public void downloadAndInstallUpdate(String apkUrl) {
            if (apkUrl == null || apkUrl.trim().isEmpty()) return;
            new Thread(() -> {
                try {
                    File updatesDir = new File(getCacheDir(), "updates");
                    if (!updatesDir.exists()) updatesDir.mkdirs();
                    File outFile = new File(updatesDir, "dot-browser-update.apk");

                    String currentUrl = apkUrl;
                    HttpURLConnection conn = null;
                    for (int redirects = 0; redirects < 6; redirects++) {
                        conn = (HttpURLConnection) new URL(currentUrl).openConnection();
                        conn.setInstanceFollowRedirects(false);
                        conn.setConnectTimeout(15000);
                        conn.setReadTimeout(30000);
                        conn.setRequestProperty("User-Agent", MOBILE_UA);
                        int code = conn.getResponseCode();
                        if (code == HttpURLConnection.HTTP_MOVED_TEMP || code == HttpURLConnection.HTTP_MOVED_PERM || code == 307 || code == 308) {
                            String loc = conn.getHeaderField("Location");
                            conn.disconnect();
                            if (loc == null) break;
                            currentUrl = loc;
                        } else {
                            break;
                        }
                    }
                    if (conn == null) throw new Exception("Connection failed");
                    long total = Build.VERSION.SDK_INT >= Build.VERSION_CODES.N
                        ? conn.getContentLengthLong()
                        : conn.getContentLength();
                    InputStream in = conn.getInputStream();
                    FileOutputStream out = new FileOutputStream(outFile);
                    byte[] buf = new byte[16384];
                    long downloaded = 0;
                    int lastPct = -1;
                    int len;
                    while ((len = in.read(buf)) != -1) {
                        out.write(buf, 0, len);
                        downloaded += len;
                        if (total > 0) {
                            int pct = (int) Math.min(100, (downloaded * 100L) / total);
                            if (pct != lastPct && (pct == 100 || pct - lastPct >= 3)) {
                                lastPct = pct;
                                int emitPct = pct;
                                runOnUiThread(() -> getBridge().getWebView().evaluateJavascript(
                                    "window.__onAndroidUpdateProgress && window.__onAndroidUpdateProgress(" + emitPct + ");",
                                    null
                                ));
                            }
                        }
                    }
                    out.flush();
                    out.close();
                    in.close();
                    conn.disconnect();

                    pendingUpdateApkFile = outFile;
                    runOnUiThread(() -> {
                        getBridge().getWebView().evaluateJavascript(
                            "window.__onAndroidUpdateReady && window.__onAndroidUpdateReady();",
                            null
                        );
                        installDownloadedUpdate();
                    });
                } catch (Throwable e) {
                    String safeErr = JSONObject.quote(e.getMessage() != null ? e.getMessage() : "Update download failed");
                    runOnUiThread(() -> getBridge().getWebView().evaluateJavascript(
                        "window.__onAndroidUpdateError && window.__onAndroidUpdateError(" + safeErr + ");",
                        null
                    ));
                }
            }).start();
        }

        @JavascriptInterface
        public void installDownloadedUpdate() {
            runOnUiThread(() -> {
                try {
                    if (pendingUpdateApkFile == null || !pendingUpdateApkFile.exists()) return;
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !getPackageManager().canRequestPackageInstalls()) {
                        Intent permIntent = new Intent(
                            Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                            Uri.parse("package:" + getPackageName())
                        );
                        startActivity(permIntent);
                        return;
                    }
                    Uri apkUri = FileProvider.getUriForFile(
                        MainActivity.this,
                        getPackageName() + ".fileprovider",
                        pendingUpdateApkFile
                    );
                    Intent intent = new Intent(Intent.ACTION_VIEW);
                    intent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                    intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(intent);
                } catch (Throwable e) {
                    String safeErr = JSONObject.quote(e.getMessage() != null ? e.getMessage() : "Install failed");
                    getBridge().getWebView().evaluateJavascript(
                        "window.__onAndroidUpdateError && window.__onAndroidUpdateError(" + safeErr + ");",
                        null
                    );
                }
            });
        }

        @JavascriptInterface
        public void checkChromiumVersion() {
            final String current = getChromiumVersion();
            new Thread(() -> {
                try {
                    URL url = new URL("https://versionhistory.googleapis.com/v1/chrome/platforms/android/channels/stable/versions?pageSize=1");
                    HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                    conn.setConnectTimeout(4000);
                    conn.setReadTimeout(4000);
                    BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream()));
                    StringBuilder sb = new StringBuilder();
                    String line;
                    while ((line = reader.readLine()) != null) sb.append(line);
                    reader.close();
                    JSONObject root = new JSONObject(sb.toString());
                    JSONArray versions = root.optJSONArray("versions");
                    String latest = current;
                    if (versions != null && versions.length() > 0) {
                        latest = versions.getJSONObject(0).optString("version", current);
                    }
                    String safeCurrent = JSONObject.quote(current);
                    String safeLatest = JSONObject.quote(latest);
                    runOnUiThread(() -> getBridge().getWebView().evaluateJavascript(
                        "window.__onAndroidChromiumCheck && window.__onAndroidChromiumCheck({current:" + safeCurrent + ",latest:" + safeLatest + "});",
                        null
                    ));
                } catch (Throwable e) {
                    String safeCurrent = JSONObject.quote(current);
                    String safeErr = JSONObject.quote(e.getMessage() != null ? e.getMessage() : "Network error");
                    runOnUiThread(() -> getBridge().getWebView().evaluateJavascript(
                        "window.__onAndroidChromiumCheck && window.__onAndroidChromiumCheck({current:" + safeCurrent + ",error:" + safeErr + "});",
                        null
                    ));
                }
            }).start();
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

        @JavascriptInterface
        public void setEdgeSwipeBack(boolean enabled) {
            edgeSwipeBackEnabled = enabled;
        }

        @JavascriptInterface
        public void openExternalUrl(String url) {
            runOnUiThread(() -> {
                try {
                    if (url == null || url.trim().isEmpty()) return;
                    Intent intent;
                    if (url.startsWith("mailto:")) {
                        intent = new Intent(Intent.ACTION_SENDTO, Uri.parse(url));
                    } else {
                        intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    }
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(intent);
                } catch (Throwable ignored) {
                }
            });
        }

        @JavascriptInterface
        public void setMediaPlaybackOptions(boolean backgroundPlayback, boolean pip) {
            backgroundMediaEnabled = backgroundPlayback;
            pipEnabled = pip;
            runOnUiThread(() -> {
                if (pageWebView != null) {
                    pageWebView.evaluateJavascript(
                        "window.__dotBgMediaEnabled = " + (backgroundPlayback ? "true" : "false") + ";",
                        null
                    );
                }
            });
        }

        @JavascriptInterface
        public void enterPictureInPicture() {
            runOnUiThread(() -> {
                if (pipEnabled && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
                    pageWebView != null && pageWebView.getVisibility() == View.VISIBLE) {
                    try {
                        PictureInPictureParams params = new PictureInPictureParams.Builder()
                            .setAspectRatio(new Rational(16, 9))
                            .build();
                        enterPictureInPictureMode(params);
                    } catch (Throwable ignored) {
                    }
                }
            });
        }

        @JavascriptInterface
        public void setPrivacyLockRequired(boolean required) {
            privacyLockRequired = required;
            runOnUiThread(() -> {
                if (required) {
                    getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
                } else {
                    getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
                }
            });
        }

        @JavascriptInterface
        public String getDeviceSecurityStatus() {
            try {
                KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
                boolean deviceSecure = km != null && km.isDeviceSecure();
                boolean biometricAvailable = false;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    BiometricManager bm = (BiometricManager) getSystemService(Context.BIOMETRIC_SERVICE);
                    if (bm != null) {
                        int res = bm.canAuthenticate(
                            BiometricManager.Authenticators.BIOMETRIC_STRONG |
                            BiometricManager.Authenticators.BIOMETRIC_WEAK
                        );
                        biometricAvailable = (res == BiometricManager.BIOMETRIC_SUCCESS);
                    }
                } else {
                    biometricAvailable = deviceSecure;
                }
                JSONObject obj = new JSONObject();
                obj.put("deviceSecure", deviceSecure);
                obj.put("biometricAvailable", biometricAvailable);
                return obj.toString();
            } catch (Throwable e) {
                return "{\"deviceSecure\":false,\"biometricAvailable\":false}";
            }
        }

        @JavascriptInterface
        @SuppressWarnings("deprecation")
        public void authenticateBiometric() {
            runOnUiThread(() -> {
                try {
                    KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
                    if (km == null || !km.isDeviceSecure()) {
                        emitBiometricResult(false, "No screen lock or biometrics configured in Android Settings.");
                        return;
                    }
                    isAuthenticatingBiometric = true;
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        BiometricPrompt.Builder builder = new BiometricPrompt.Builder(MainActivity.this)
                            .setTitle("Unlock .BROWSER")
                            .setSubtitle("Verify with Biometrics or Device PIN");
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                            builder.setAllowedAuthenticators(
                                BiometricManager.Authenticators.BIOMETRIC_STRONG |
                                BiometricManager.Authenticators.BIOMETRIC_WEAK |
                                BiometricManager.Authenticators.DEVICE_CREDENTIAL
                            );
                        } else {
                            builder.setDeviceCredentialAllowed(true);
                        }
                        BiometricPrompt prompt = builder.build();
                        prompt.authenticate(
                            new CancellationSignal(),
                            ContextCompat.getMainExecutor(MainActivity.this),
                            new BiometricPrompt.AuthenticationCallback() {
                                @Override
                                public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                                    emitBiometricResult(true, "");
                                }

                                @Override
                                public void onAuthenticationError(int errorCode, CharSequence errString) {
                                    emitBiometricResult(false, errString != null ? errString.toString() : "Authentication cancelled.");
                                }

                                @Override
                                public void onAuthenticationFailed() {
                                    // System prompt stays open for retry
                                }
                            }
                        );
                    } else {
                        Intent intent = km.createConfirmDeviceCredentialIntent(
                            "Unlock .BROWSER",
                            "Verify your device PIN, pattern, or password"
                        );
                        if (intent != null) {
                            startActivityForResult(intent, REQ_DEVICE_CREDENTIAL);
                        } else {
                            emitBiometricResult(false, "Device credential prompt unavailable.");
                        }
                    }
                } catch (Throwable e) {
                    emitBiometricResult(false, e.getMessage() != null ? e.getMessage() : "Biometric verification failed.");
                }
            });
        }
    }
}
