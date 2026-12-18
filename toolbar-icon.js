"use strict"

// Colours the toolbar icon to match the current Firefox theme.
// Uses the theme's own icon/toolbar text colour when it defines one, otherwise falls back to
// Firefox's default light/dark toolbar icon colours based on the browser's colour scheme.

var toolbarIcon = (function () {
  var PATH =
    "M256 128c0 70.692-57.308 128-128 128S0 198.692 0 128 57.308 0 128 0s128 57.308 128 128zM77 189.6c-16.733 0-16.733 0-16.733-16.733V81c0-16.733 0-16.733 16.733-16.733h3.334c16.733 0 16.733 0 16.733 16.733v91.867c0 16.733 0 16.733-16.733 16.733zm44.041 0c-5.699 0-8.508-2.809-8.508-8.508V72.774c0-5.698 2.809-8.507 8.508-8.507h37.537c32.178 0 52.628 32.273 52.628 63.025S190.578 189.6 158.578 189.6z"
  var darkQuery = window.matchMedia("(prefers-color-scheme: dark)")

  function toCss(color) {
    if (Array.isArray(color)) return "rgb(" + color.slice(0, 3).join(",") + ")"
    return color
  }

  function pickColor(theme) {
    var colors = (theme && theme.colors) || {}
    var themed = toCss(colors.icons) || toCss(colors.toolbar_text)
    if (themed) return themed
    return darkQuery.matches ? "#fbfbfe" : "#5b5b66"
  }

  function render(theme) {
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 256 256">' +
      '<path fill="' + pickColor(theme) + '" fill-rule="evenodd" d="' + PATH + '"/></svg>'
    var url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)
    return browser.browserAction.setIcon({ path: url })
  }

  function refresh() {
    return browser.theme.getCurrent().then(render, function () {
      return render(null)
    })
  }

  refresh()
  browser.theme.onUpdated.addListener(refresh)
  darkQuery.addEventListener("change", refresh)

  return { refresh: refresh }
})()
