'use strict'

pb.addEventListener('signed_in', function(e) {
    pb.updateIcon()

    pb.addEventListener('notifications_changed', function(e) {
        pb.updateIcon()
    })
})

pb.loadSettings = function() {
    pb.settings = {
        'colorScheme': localStorage['colorScheme'] || (localStorage['darkMode'] === 'true' ? 'dark' : 'system'),
        'openMyLinksAutomatically': localStorage['openMyLinksAutomatically'] !== 'false',
        'onlyShowTitles': localStorage['onlyShowTitles'] === 'true',
        'playSound': localStorage['playSound'] === 'true',
        'showMirrors': localStorage['showMirrors'] !== 'false',
        'showContextMenu': localStorage['showContextMenu'] !== 'false',
        'notificationDuration': parseInt(localStorage['notificationDuration']) || 0,
        'snoozedUntil': localStorage['snoozedUntil'] ? parseInt(localStorage['snoozedUntil']) || 0 : 0,
        'showNotificationCount': localStorage['showNotificationCount'] !== 'false',
        'hideSignInReminder': localStorage['hideSignInReminder'] === 'true',
        'allowInstantPush': localStorage['allowInstantPush'] === 'true',
        'instantPushIden': localStorage['instantPushIden'],
        'automaticallyAttachLink': localStorage['automaticallyAttachLink'] !== 'false',
        'disableAnalytics': localStorage['disableAnalytics'] === 'true',
        'needsDataApproval': localStorage['needsDataApproval'] === 'true'
    }

    pb.updateContextMenu()
    pb.updateIcon()

    clearTimeout(pb.snoozeTimeout)
    if (pb.isSnoozed()) {
        pb.snoozeTimeout = setTimeout(function() {
            delete localStorage.snoozedUntil
            pb.loadSettings()
        }, localStorage.snoozedUntil - Date.now())
    }
}

pb.saveSettings = function() {
    Object.keys(pb.settings).forEach(function(key) {
        localStorage[key] = pb.settings[key]
    })

    pb.dispatchEvent('notifications_changed')
}

pb.snooze = function() {
    localStorage.snoozedUntil = Date.now() + (60 * 60 * 1000)
    pb.loadSettings()
}

pb.unsnooze = function() {
    delete localStorage.snoozedUntil
    pb.loadSettings()
}

pb.isSnoozed = function() {
    return pb.settings.snoozedUntil > Date.now()
}

pb.updateIcon = function() {
    if (!localStorage.apiKey) {
        chrome.browserAction.setBadgeBackgroundColor({ 'color': '#e85845' })
        chrome.browserAction.setBadgeText({ 'text': '1' })
        return
    }

    if (pb.isSnoozed()) {
        chrome.browserAction.setBadgeText({ 'text': 'zzz' })

        chrome.browserAction.setBadgeBackgroundColor({ 'color': '#4a4a4a' })
    } else {
        var notificationCount = Object.keys(pb.notifier.active).length
        chrome.browserAction.setBadgeText({
            'text': (notificationCount > 0 && pb.settings.showNotificationCount) ? '' + notificationCount : ''
        })

        chrome.browserAction.setBadgeBackgroundColor({ 'color': '#e85845' })
    }
}
