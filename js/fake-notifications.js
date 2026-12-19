'use strict'

window.fakeNotifications = {}

// Words that suggest a message contains a one-time code
var otpKeywords = new RegExp(
    '\\b(?:code|otp|passcode|pass code|pin|one[- ]?time|verification|verify|security|authenticat\\w*|2fa|two[- ]factor|' +
        'log ?in|sign ?in|confirm\\w*|token|password|c[oó]digo|codice|kod|kode|m[aã])\\b' +
        '|验证|驗證|認証|コード|인증|코드|รหัส',
    'gi'
)

// A run of 4-8 digits, or two groups of 3-4 digits split by a space or hyphen (e.g. 123-456).
// Not part of a bigger number, price, time, date, phone number, order number, etc.
var otpCandidate = /(?<![\d.,$€£¥฿:\/@#+%]|\d[- ])(\d{3,4}[- ]\d{3,4}|\d{4,8})(?![\d@%:\/]|[.,]\d)/g

// Finds a one-time code in some text. Returns { start, end, value } (value has separators removed), or null
fakeNotifications.findOtp = function(text) {
    if (!text) {
        return null
    }

    var keywords = []
    var match
    otpKeywords.lastIndex = 0
    while ((match = otpKeywords.exec(text))) {
        keywords.push({ 'start': match.index, 'end': match.index + match[0].length })
    }
    if (keywords.length == 0) {
        return null
    }

    var best = null
    otpCandidate.lastIndex = 0
    while ((match = otpCandidate.exec(text))) {
        var start = match.index
        var end = start + match[0].length

        // A 4-digit number that looks like a year needs a strong hint that it's a code
        if (/^(19|20)\d\d$/.test(match[0]) && !/code|otp|\bpin\b|passcode|verification|token/i.test(text.slice(Math.max(0, start - 25), end + 25))) {
            continue
        }

        // Distance to the nearest keyword, slightly preferring a code that comes after the keyword
        var distance = Infinity
        keywords.forEach(function(keyword) {
            var d
            if (start >= keyword.end) {
                d = start - keyword.end
            } else if (end <= keyword.start) {
                d = (keyword.start - end) + 0.5
            } else {
                d = 0
            }
            distance = Math.min(distance, d)
        })

        if (distance <= 60 && (!best || distance < best.distance)) {
            best = { 'start': start, 'end': end, 'value': match[0].replace(/[- ]/g, ''), 'distance': distance }
        }
    }

    return best
}

var legacyCopy = function(text) {
    var textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()

    var ok = false
    try {
        ok = document.execCommand('copy')
    } catch (e) {
    }
    document.body.removeChild(textarea)

    return ok ? Promise.resolve() : Promise.reject()
}

var copyToClipboard = function(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).catch(function() {
            return legacyCopy(text)
        })
    }

    return legacyCopy(text)
}

// Fills the message element, turning any one-time code into a click-to-copy highlight
var renderMessage = function(container, text) {
    text = text || ''

    var otp = fakeNotifications.findOtp(text)
    if (!otp) {
        container.textContent = text
        return
    }

    var code = document.createElement('span')
    code.className = 'fake-notification-otp'
    code.textContent = text.slice(otp.start, otp.end)
    code.title = chrome.i18n.getMessage('click_to_copy')
    code.setAttribute('data-copied', chrome.i18n.getMessage('copied'))

    code.onclick = function(e) {
        // Don't trigger the notification's own click action
        e.stopPropagation()

        copyToClipboard(otp.value).then(function() {
            code.classList.add('copied')
            setTimeout(function() {
                code.classList.remove('copied')
            }, 2000)
        }, function() {
        })
    }

    container.appendChild(document.createTextNode(text.slice(0, otp.start)))
    container.appendChild(code)
    container.appendChild(document.createTextNode(text.slice(otp.end)))
}

window.fakeNotifications.renderNotification = function(options, onclose) {
    var image = document.createElement('img')
    image.className = 'fake-notification-image'
    image.src = options.iconUrl

    var imageHolder = document.createElement('div')
    imageHolder.className = 'fake-notification-image-holder'
    imageHolder.appendChild(image)

    var title = document.createElement('div')
    title.className = 'fake-notification-title'
    title.textContent = options.title

    var message = document.createElement('div')
    message.className = 'fake-notification-message'

    if (options.allItems) {
        options.allItems.forEach(function(item) {
            message.textContent += item.title + ' ' + item.message + '\n'
        })
    } else {
        renderMessage(message, options.fullMessage)
    }

    var contextMessage = document.createElement('div')
    contextMessage.className = 'fake-notification-context-message'
    contextMessage.textContent = options.contextMessage

    var textHolder = document.createElement('div')
    textHolder.className = 'fake-notification-text-holder fake-notification-bottom-border'
    textHolder.onclick = function() {
        if (options.onclick) {
            options.onclick()
        }
        if (onclose) {
            onclose()
        }
    }

    textHolder.appendChild(title)
    textHolder.appendChild(message)
    textHolder.appendChild(contextMessage)

    var buttonsHolder = document.createElement('div')
    if (options.allButtons) {
        options.allButtons.forEach(function(button) {
            buttonsHolder.appendChild(makeButton(button, onclose))
        })
    }

    var div = document.createElement('div')
    div.className = 'fake-notification'
    div.appendChild(imageHolder)
    div.appendChild(textHolder)
    div.appendChild(buttonsHolder)

    if (onclose) {
        var close = document.createElement('img')
        close.src = '/img/action_cancel.png'
        close.className = 'fake-notification-close'
        close.onclick = onclose
        div.appendChild(close)
    }

    return div
}

var makeButton = function(button, onclose) {
    var image = document.createElement('img')
    image.className = 'fake-notification-button-icon'
    image.src = button.iconUrl
    
    var label = document.createElement('span')
    label.textContent = button.title

    var div = document.createElement('div')
    div.className = 'fake-notification-button fake-notification-bottom-border'
    div.onclick = function() {
        button.onclick()
        if (onclose) {
            onclose()
        }
    }

    div.appendChild(image)
    div.appendChild(label)

    return div
}
