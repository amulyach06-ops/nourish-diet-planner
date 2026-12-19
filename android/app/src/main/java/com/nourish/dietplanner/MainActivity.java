package com.nourish.dietplanner;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.MimeTypeMap;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.IOException;
import java.io.InputStream;

/**
 * Hosts the bundled Nourish web app inside a WebView.
 *
 * The files in src/main/assets are served on a fixed https origin by
 * intercepting requests, so localStorage (checkmarks, weight entries,
 * settings) persists reliably without needing any external dependency.
 */
public class MainActivity extends Activity {

    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String APP_URL = "https://" + APP_HOST + "/assets/index.html";

    private WebView webView;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        setContentView(webView);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                String path = url.getPath();
                if (!APP_HOST.equals(url.getHost()) || path == null || !path.startsWith("/assets/")) {
                    return null;
                }
                String assetPath = path.substring("/assets/".length());
                if (assetPath.contains("..")) {
                    return null;
                }
                try {
                    InputStream stream = getAssets().open(assetPath);
                    String mime = mimeTypeFor(assetPath);
                    return new WebResourceResponse(mime, "utf-8", stream);
                } catch (IOException e) {
                    return null;
                }
            }
        });

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.loadUrl(APP_URL);
    }

    private static String mimeTypeFor(String assetPath) {
        String ext = MimeTypeMap.getFileExtensionFromUrl(assetPath);
        String mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
        if (mime != null) {
            return mime;
        }
        if ("css".equals(ext)) {
            return "text/css";
        }
        if ("js".equals(ext)) {
            return "application/javascript";
        }
        if ("html".equals(ext)) {
            return "text/html";
        }
        return "application/octet-stream";
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
