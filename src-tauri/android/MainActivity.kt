package io.github.halty323.gramalyzer

import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat

/**
 * Gramalyzer's Android activity. `tauri android init` generates a plain one; .github/workflows/mobile.yml copies this
 * file over it.
 *
 * The app draws edge to edge, under the status bar and the gesture bar, but Android's WebView leaves CSS
 * env(safe-area-inset-*) at 0, so the page can't tell how tall those bars are and its top bar ends up under the clock.
 * This activity tells it: the page reads window.GramalyzerInsets.top() and bottom() (CSS pixels) when it starts and
 * gets window.__setInsets(top, bottom) whenever they change (rotation, split screen). The page also asks for dark or
 * light status bar icons to match its theme (see src/platform.ts).
 */
class MainActivity : TauriActivity() {
  @Volatile private var top = 0f
  @Volatile private var bottom = 0f

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
  }

  override fun onWebViewCreate(webView: WebView) {
    webView.addJavascriptInterface(Bars(), "GramalyzerInsets")
    ViewCompat.setOnApplyWindowInsetsListener(webView) { view, insets ->
      val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
      val density = view.resources.displayMetrics.density
      top = bars.top / density
      bottom = bars.bottom / density
      (view as WebView).evaluateJavascript("window.__setInsets&&window.__setInsets($top,$bottom)", null)
      insets
    }
    ViewCompat.requestApplyInsets(webView)
  }

  inner class Bars {
    @JavascriptInterface fun top(): Float = top
    @JavascriptInterface fun bottom(): Float = bottom
    @JavascriptInterface fun lightBars(light: Boolean) {
      runOnUiThread {
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        controller.isAppearanceLightStatusBars = light
        controller.isAppearanceLightNavigationBars = light
      }
    }
  }
}
