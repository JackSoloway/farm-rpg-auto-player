/* Account identity is assigned by worker.php; the native bridge supplies installation credentials only. */
(function () {
    'use strict';
    var config = document.getElementById('push-config');
    var policyConfig = document.getElementById('notification-policy-config'), runtimeMode = null;
    var browser = window.navigator || {};
    var iosClient = !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.usernameCallback)
        || /iPhone|iPad|iPod/i.test(browser.userAgent || '')
        || (browser.platform === 'MacIntel' && browser.maxTouchPoints > 1);
    var iosBridge = window.farmPushNative && window.farmPushNative.platform === 'ios'
        && (window.farmPushNative.protocolVersion === 1 || window.farmPushNative.protocolVersion === 2 || window.farmPushNative.protocolVersion === 3 || window.farmPushNative.protocolVersion === 4);
    var nativeIos = iosClient && iosBridge && (!!policyConfig || !config || config.dataset.iosEnabled === '1');
    var native = iosClient && !nativeIos ? null : window.farmPushNative;
    function updateSettingsLinks() {
        if (!document.querySelectorAll) return;
        Array.prototype.forEach.call(document.querySelectorAll('.push-settings-link'), function (link) {
            link.style.display = (iosClient && !nativeIos) || (policyConfig && runtimeMode !== null && !config) ? 'none' : '';
        });
    }
    var localAlarmConfig = document.getElementById('android-local-crop-alarms');
    var localCropAlarms = !native || (!config && !policyConfig) || (!!localAlarmConfig && localAlarmConfig.dataset.enabled === '1');
    var deviceEdited = false, mailboxLegacyState = null, mailboxNativeActive = true;
    var settingsSession = null, settingsSaving = null, settingsGuard = null;
    function settingsControls() {
        return Array.prototype.slice.call(document.querySelectorAll('#android-push-preferences input[type=checkbox]'));
    }
    function settingsValues() {
        var values = {};
        settingsControls().forEach(function (control) { values[control.id] = !!control.checked; });
        return values;
    }
    function settingsActive() {
        if (!settingsSession || stopped) return false;
        if (mainView.activePage && mainView.activePage.name === 'notifications') return true;
        try { return new URL(mainView.url || '/', location.origin + '/').pathname === '/settings_notifications.php'; }
        catch (ignored) { return false; }
    }
    function settingsDirty() {
        return !!settingsSession && (settingsSession.firstSetup || JSON.stringify(settingsValues()) !== settingsSession.baseline);
    }
    function updateSettingsGuard() { if (settingsGuard) settingsGuard.changed(); }
    function rememberSettingsBaseline() {
        if (!settingsSession || settingsSession.touched || settingsSaving) return;
        settingsSession.values = settingsValues();
        settingsSession.baseline = JSON.stringify(settingsSession.values);
        updateSettingsGuard();
    }
    function discardSettings() {
        if (!settingsSession) return;
        var values = settingsSession.values;
        settingsControls().forEach(function (control) {
            control.checked = !!values[control.id];
            if (control.setAttribute) control.setAttribute('aria-checked', String(control.checked));
        });
        settingsSession.firstSetup = false;
        settingsSession.touched = false;
        deviceEdited = false;
        updateSetupVisibility();
        updateSettingsGuard();
    }
    function installSettingsGuard() {
        if (settingsGuard || typeof window.farmPushSettingsGuard !== 'function') return;
        settingsGuard = window.farmPushSettingsGuard({view:mainView, app:myApp,
            active:settingsActive, dirty:settingsDirty, save:saveSettings,
            saving:function () { return settingsSaving; }, discard:discardSettings});
    }
    var pending = {}, sequence = 0, syncing = false, syncPromise = null, resync = false, stopped = false, pollCrops = false;
    var policyInterval = 10000, policyCheckedAt = 0, lastPolicyState = null;
    var refreshLegacyTimers = false, refreshPolicy = false, ackRetryTimer = null;
    var invitationPending = !!config && config.dataset.invitationPending === '1';
    var invitationUser = config && config.dataset.userId;
    var invitationConfigured = false, invitationShown = false, invitationChecking = false, invitationTimer = null;
    function invitationHomeReady() {
        if (stopped || !native || !invitationConfigured || !mailboxNativeActive || document.hidden || document.readyState === 'loading') return false;
        var url; try { url = new URL(mainView.url || '/', location.origin + '/'); } catch (ignored) { return false; }
        if (url.pathname !== '/' && url.pathname !== '/index.php') return false;
        var page = mainView.activePage;
        if (page && page.name !== 'index-1') return false;
        // The initial Framework7 page has no page-on-center class yet.
        var home = page && page.container ? page.container.querySelector('.push-invitation-home')
            : document.querySelector('.view-main .page-on-center .push-invitation-home');
        return !!home && Number(home.dataset.farmingLevel) >= 5;
    }
    function invitationDialogOpen() {
        return !!document.querySelector('.modal-in, .modal-out, .panel.active, .page-from-right-to-center, .page-from-left-to-center');
    }
    function scheduleInvitation() {
        if (!invitationPending || invitationShown || invitationChecking || invitationTimer !== null || !invitationHomeReady()) return;
        invitationTimer = setTimeout(function () { invitationTimer = null; showInvitation(); }, 600);
    }
    function showInvitation() {
        if (!invitationPending || invitationShown || !invitationHomeReady()) return;
        if (invitationDialogOpen()) { scheduleInvitation(); return; }
        invitationChecking = true;
        // Recheck the account before display: another device may have saved setup or chosen Not now.
        post('push_invitation', {choice:'check'}).then(function (result) {
            if (stopped || String(result.user_id) !== invitationUser) return;
            invitationPending = result.invitation_pending === true;
            if (!invitationPending || !invitationHomeReady() || invitationDialogOpen()) return;
            invitationShown = true;
            myApp.modal({title:'Notifications', text:'Get announcements and other notifications on this device', verticalButtons:true, buttons:[
                {text:'Not now', onClick:function () {
                    if (stopped) return;
                    dismissInvitation().catch(function () {
                        if (!stopped && window.alertUser) window.alertUser('Unable to save your notification setup choice. Please try again later.');
                    });
                }},
                {text:'Set up notifications', onClick:function () { if (stopped) return; mainView.router.loadPage('settings_notifications.php'); }}
            ]});
        }).catch(function () {
            // A later foreground/navigation event may retry; never interrupt login with an error dialog.
        }).then(function () { invitationChecking = false; });
    }
    function dismissInvitation() {
        invitationPending = false;
        return post('push_invitation', {choice:'not_now'});
    }
    function showSection(id, visible) {
        var section = document.getElementById(id);
        if (section) { section.hidden = !visible; section.style.display = visible ? '' : 'none'; }
    }
    function updateSetupVisibility() {
        var preferences = document.getElementById('android-push-preferences');
        if (!preferences) return;
        var firstSetup = !!native && preferences.dataset.newSetup === '1';
        var device = document.getElementById('push-device-enabled');
        var collapsed = firstSetup && device && !device.checked;
        var runtimeIos = preferences.dataset.runtimeIos === '1';
        Array.prototype.forEach.call(document.querySelectorAll('#android-push-preferences [data-push-ios-work]'), function (row) {
            var visible = runtimeIos || row.dataset.pushIosWork === 'firebase';
            row.hidden = !visible;
            row.style.display = visible ? '' : 'none';
        });
        ['push-category-settings','push-save-section','push-settings-search'].forEach(function (id) { showSection(id, !collapsed); });
        showSection('push-permission-guidance', !collapsed);
        showSection('push-setup-defer', !!collapsed);
        var content = document.getElementById('push-settings-content');
        // Keep Framework7's navbar spacing while removing the hidden searchbar's extra row.
        if (content) content.style.paddingTop = collapsed ? '44px' : '';
    }
    function nativeCall(action, values) {
        return new Promise(function (resolve, reject) {
            if (!native) return reject(new Error('Use the updated Android app for device settings.'));
            var id = ++sequence;
            var timer = setTimeout(function () { delete pending[id]; reject(new Error('The app did not respond.')); }, 10000);
            pending[id] = function (value) { clearTimeout(timer); if (value.error) reject(new Error(value.error)); else resolve(value); };
            native.postMessage(JSON.stringify(Object.assign({action: action, id: id}, values || {})));
        });
    }
    if (native) native.onmessage = function (event) {
        try {
            var reply = JSON.parse(event.data), callback = pending[reply.id];
            if (callback) { delete pending[reply.id]; callback(reply); }
        } catch (ignored) { }
    };
    function registrationState(state) {
        var copy = Object.assign({},state);
        // Toast previews and native tap handles stay on this device.
        delete copy.foreground_notifications;
        delete copy.foreground_keys;
        return JSON.stringify(copy);
    }
    function post(action, values) {
        if (!config && !policyConfig) return Promise.reject(new Error('Notifications are not enabled for this account yet.'));
        var data = new URLSearchParams(Object.assign({csrf_token: (config || policyConfig).dataset.csrf}, values || {}));
        return fetch('worker.php?go=' + action, {method: 'POST', credentials: 'same-origin', body: data}).then(function (response) {
            return response.json();
        }).then(function (response) {
            if (response.status !== 'success') {
                var error = new Error(response.message || 'Unable to save notifications.');
                error.reloadRequired = response.reload_required === true;
                throw error;
            }
            return response;
        });
    }
    function showState(state) {
        mailboxLegacyState = state.mailbox_items_protocol === 1 && state.enabled && state.mailbox_items_permission ? {installation_id:state.installation_id,secret:state.secret} : null;
        if (window.farmMentions) window.farmMentions.setForeground(state.foreground !== false);
        var panel = document.getElementById('push-device-settings');
        if (!panel) return;
        panel.hidden = false;
        var deviceControl = document.getElementById('push-device-enabled');
        var preferencesPanel = document.getElementById('android-push-preferences');
        var runtimeIos = nativeIos && state.notification_mode_protocol === 1;
        if (preferencesPanel) preferencesPanel.dataset.runtimeIos = runtimeIos ? '1' : '0';
        var newSetup = !!(preferencesPanel && preferencesPanel.dataset && preferencesPanel.dataset.newSetup === '1');
        if (!deviceEdited) deviceControl.checked = newSetup || !!state.enabled;
        if (deviceControl.setAttribute) deviceControl.setAttribute('aria-checked', deviceControl.checked ? 'true' : 'false');
        updateSetupVisibility();
        rememberSettingsBaseline();
        var permissionNotRequested = state.permission_prompt_unrequested === true;
        var cropStatus = document.getElementById('push-crop-status');
        if (cropStatus) cropStatus.textContent = nativeIos ? (!runtimeIos && state.legacy_local_alarms ? 'Local crop alarms are enabled in this build; Firebase harvest alerts are off.' : '') : state.crop_protocol !== 1 ? 'Update the Android app for cross-device harvest alerts.'
            : permissionNotRequested ? '' : state.crop_permission ? '' : 'Android is blocking harvest alerts. Enable Crop Notifications in Android notification settings.';
        var mentionStatus = document.getElementById('push-mention-status');
        if (mentionStatus) mentionStatus.textContent = nativeIos ? '' : state.mention_protocol !== 1 ? 'Update the Android app for chat mention alerts.'
            : permissionNotRequested ? '' : state.mention_permission ? '' : 'Android is blocking chat mention alerts. Enable Chat Mentions in Android notification settings.';
        ['kitchen','mailbox','stir','taste','season','mailbox_items'].forEach(function (kind) {
            var status = document.getElementById('push-' + kind + '-status');
            if (status) status.textContent = nativeIos ? (kind === 'kitchen' && !runtimeIos && state.legacy_local_alarms ? 'Local meal alarms are enabled in this build; Firebase meal alerts are off.' : '') : state.activity_protocol !== 1 ? 'Update the Android app for these alerts.'
                : permissionNotRequested ? '' : state[kind + '_permission'] ? '' : 'Android is blocking ' + (kind === 'kitchen' ? 'meal ready alerts' : kind === 'mailbox_items' ? 'Mailbox item alerts' : 'new message alerts') + '. Check Android notification settings.';
            if (status && kind === 'mailbox_items' && state.mailbox_items_protocol !== 1) status.textContent = 'Update Farm RPG to receive Mailbox item notifications.';
        });
        var actionStatus = document.getElementById('push-kitchen-action-status');
        if (actionStatus) {
            actionStatus.textContent = state.kitchen_action_protocol !== 1 ? 'Update the app for Stir, Taste, and Season alerts.'
                : permissionNotRequested || state.kitchen_action_permission ? '' : 'Kitchen action notifications are blocked in system settings.';
            actionStatus.hidden = !actionStatus.textContent;
        }
        document.getElementById('push-device-status').textContent = !state.configured
            ? 'Firebase is not configured in this app build.' : permissionNotRequested
            ? 'Notification permission hasn’t been granted yet. Enable notifications on this device and save to continue.' : !state.permission
            ? (nativeIos ? 'iOS is blocking notifications. Enable them in iOS notification settings.' : 'Android is blocking announcements. Enable them in Android notification settings.')
            : !state.token ? 'Waiting for Firebase registration. Check your internet connection.' : 'Notifications are allowed on this device.';
        ['crop','mention','kitchen','mailbox','mailbox_items'].forEach(function (kind) {
            var notice = document.getElementById('push-' + kind + '-status');
            if (notice) notice.hidden = !notice.textContent;
        });
    }
    function updateLegacyControls() {
        if (!document.querySelectorAll) return;
        Array.prototype.forEach.call(document.querySelectorAll('[data-legacy-notification-controls]'), function (section) {
            var local = runtimeMode !== 'firebase';
            section.hidden = !local; section.style.display = local ? '' : 'none';
            Array.prototype.forEach.call(section.querySelectorAll('input'),function (input) {input.disabled = !local;});
        });
    }
    function policyStateKey(state) {
        return JSON.stringify([state.user_id, state.installation_id, state.secret, state.policy_epoch,
            state.enabled, state.os_permission, state.permission, state.configured, state.token, state.project_id]);
    }
    function clearAckRetry() {
        if (ackRetryTimer === null) return;
        clearTimeout(ackRetryTimer);
        ackRetryTimer = null;
    }
    function sync(gameplayChanged, forcePolicy) {
        if (!native || (!config && !policyConfig) || stopped) return Promise.resolve();
        if (gameplayChanged) refreshLegacyTimers = true;
        if (forcePolicy) refreshPolicy = true;
        if (syncing) { resync = true; return syncPromise; }
        var checkLegacyTimers = refreshLegacyTimers;
        refreshLegacyTimers = false;
        if (refreshPolicy) lastPolicyState = null;
        refreshPolicy = false;
        syncing = true;
        syncPromise = nativeCall('status').then(function (reply) {
            if (stopped || !policyConfig || reply.state.notification_mode_protocol !== 1) return reply;
            var before = reply.state;
            var stateKey = policyStateKey(before), checkedAt = Date.now(), policy;
            // Legacy policy carries the current alarm deadlines. Firebase sends those updates through push_sync.
            if (lastPolicyState && lastPolicyState.key === stateKey && lastPolicyState.mode === before.notification_mode
                && lastPolicyState.revision === before.notification_revision
                && checkedAt >= policyCheckedAt && checkedAt - policyCheckedAt < policyInterval
                && !(checkLegacyTimers && runtimeMode === 'legacy')) return reply;
            return post('notification_policy', {state:registrationState(before)}).then(function (result) {
                if (stopped || String(result.user_id) !== policyConfig.dataset.userId) throw new Error('Account changed. Reopen the game.');
                // Eligibility may change while this document is open (for example, gaining Beta).
                // The initial page's Firebase config must not freeze subscription/welcome sync.
                policy = result.notification_policy;
                if (typeof policy.eligible === 'boolean') {
                    config = policy.eligible ? {dataset:Object.assign({}, policyConfig.dataset,
                        {iosEnabled:policy.ios_enabled ? '1' : '0'})} : null;
                    invitationUser = policyConfig.dataset.userId;
                    invitationPending = policy.eligible && policy.invitation_pending === true;
                }
                return nativeCall('policy', Object.assign({},result,{policy_epoch:before.policy_epoch || ''}));
            }).then(function (applied) {
                if (stopped) return applied;
                runtimeMode = applied.state.notification_mode;
                localCropAlarms = runtimeMode === 'legacy';
                updateSettingsLinks();
                updateLegacyControls();
                if (stateKey === policyStateKey(applied.state) && String(applied.state.user_id) === policyConfig.dataset.userId
                    && runtimeMode === policy.mode && applied.state.notification_revision === policy.revision) {
                    lastPolicyState = {key:stateKey, mode:runtimeMode, revision:applied.state.notification_revision};
                    policyCheckedAt = checkedAt;
                } else {
                    lastPolicyState = null;
                }
                if (before.user_id !== applied.state.user_id || before.enabled !== applied.state.enabled) resync = true;
                return applied;
            });
        }).then(function (reply) {
            if (stopped) return;
            showState(reply.state);
            invitationConfigured = !!reply.state.configured && reply.state.foreground !== false;
            scheduleInvitation();
            if (!config || (runtimeMode !== null && runtimeMode !== 'firebase')) {
                clearAckRetry();
                mailboxLegacyState = null; pollCrops = false;
                if (window.farmMentions) window.farmMentions.setEligibility(false);
                if (window.farmPushToasts) window.farmPushToasts.update({foreground_keys:[],foreground_notifications:[]},{});
                return;
            }
            if (!reply.state.configured) return;
            if (!reply.state.token) return;
            return post('push_sync', {state: registrationState(reply.state)}).then(function (result) {
                if (stopped) return;
                var revisionChanged = policyConfig && typeof result.notification_revision === 'string'
                    && result.notification_revision !== reply.state.notification_revision;
                if (revisionChanged) lastPolicyState = null;
                if (window.farmMentions) window.farmMentions.setEligibility(result.mention_tracking);
                if (typeof result.local_crop_alarms === 'boolean') localCropAlarms = result.local_crop_alarms;
                return nativeCall('ack', Object.assign({}, result, {user_id: String(result.user_id),policy_epoch:reply.state.policy_epoch || ''})).then(function (ack) {
                    if (stopped) return;
                    if (window.farmPushToasts) window.farmPushToasts.update(ack.state, {
                        shown:function (key) { nativeCall('foregroundShown',{key:key}).catch(function () {}); },
                        tap:function (key) { nativeCall('foregroundTap',{key:key}).then(function () { return sync(); }).catch(function () {}); }
                    });
                    pollCrops = !!result.crops || !!(ack.state.crop_event_ids && ack.state.crop_event_ids.length);
                    var pendingAck = (ack.state.crop_acks && ack.state.crop_acks.length)
                        || (ack.state.crop_group_acks && ack.state.crop_group_acks.length)
                        || (ack.state.activity_acks && ack.state.activity_acks.length)
                        || (ack.state.mailbox_items_ack && ack.state.mailbox_items_ack !== '0');
                    if (!pendingAck && !revisionChanged) clearAckRetry();
                    else if (ackRetryTimer === null) {
                        ackRetryTimer = setTimeout(function () {
                            ackRetryTimer = null;
                            if (!syncing) sync().catch(function () {});
                        }, 1000);
                    }
                    if (ack.chat_target && window.farmMentions) window.farmMentions.openTarget(ack.chat_target).then(function (opened) {
                        if (opened) nativeCall('mentionTargetHandled', {event_id:ack.chat_target.event_id});
                    });
                    if (ack.destination) {
                        // Support notifications issued by the earlier composer too.
                        var destination = /^(news|updates)\.php$/.test(ack.destination) ? 'about.php' : ack.destination;
                        if (destination === 'farm.php') destination = 'index.php';
                        if (/^quests\.php\?id=[1-9][0-9]{0,9}$/.test(destination)) destination = destination.replace('quests.php', 'quest.php');
                        var url = new URL(destination, location.origin + '/');
                        if (url.origin === location.origin) {
                            var current = new URL(mainView.url || '/', location.origin + '/');
                            mainView.router.loadPage({url: url.pathname + url.search, ignoreCache: true,
                                reload: current.pathname === url.pathname && current.search === url.search});
                        }
                    }
                    // Queue only after native ack has persisted ownership and subscription.
                    var welcome = result.welcome_pending
                        ? post('push_welcome', {state: registrationState(ack.state)}) : Promise.resolve();
                    return welcome;
                });
            });
        }).catch(function (error) {
            if (nativeIos && error.reloadRequired) nativeCall('reloadForLogin').catch(function () {});
            var status = document.getElementById('push-save-status');
            if (status) status.textContent = error.message;
            syncing = false;
            throw error;
        }).then(function () {
            syncing = false;
            if (resync) { resync = false; return sync(); }
        });
        return syncPromise;
    }
    function initSettings() {
        var panel = document.getElementById('android-push-preferences');
        if (iosClient && !nativeIos) {
            if (panel) { panel.remove(); mainView.router.loadPage('settings_options.php'); }
            return;
        }
        if (panel) panel.style.display = '';
        if (!panel) return;
        if (!settingsSession || settingsSession.panel !== panel) {
            deviceEdited = false;
            var device = document.getElementById('push-device-enabled');
            if (native && panel.dataset.newSetup === '1' && device) {
                device.checked = true;
                if (device.setAttribute) device.setAttribute('aria-checked', 'true');
            }
            settingsSession = {panel:panel, firstSetup:panel.dataset.newSetup === '1', touched:false};
            updateSetupVisibility();
            rememberSettingsBaseline();
        }
        installSettingsGuard();
        updateSettingsGuard();
        settingsControls().forEach(function (control) {
            control.onchange = function () {
                if (settingsSession) settingsSession.touched = true;
                if (control.id === 'push-device-enabled') { deviceEdited = true; updateSetupVisibility(); }
                control.setAttribute('aria-checked', control.checked ? 'true' : 'false');
                updateSettingsGuard();
            };
        });
        var status = document.getElementById('push-save-status');
        if (!status) return;
        status.textContent = '';
        var browserGuidance = document.getElementById('push-browser-guidance');
        if (browserGuidance) {
            browserGuidance.hidden = !!native;
            if (config && config.dataset.iosEnabled === '1') browserGuidance.textContent = 'These settings apply to your enabled Android and iOS devices.';
        }
        updateSetupVisibility();
        if (native) nativeCall('status').then(function (reply) { showState(reply.state); });
        var defer = document.getElementById('push-not-now');
        if (defer) defer.onclick = function () {
            var button = this, message = document.getElementById('push-defer-status');
            button.disabled = true;
            if (message) message.textContent = '';
            dismissInvitation().then(function () {
                settingsSession = null; deviceEdited = false; updateSettingsGuard();
                mainView.router.loadPage({url:'index.php', ignoreCache:true, reload:true});
            }).catch(function () {
                if (message) message.textContent = 'Unable to save your choice. Please try again.';
            }).then(function () { button.disabled = false; });
        };
        document.getElementById('push-system-settings').onclick = function () { nativeCall('systemSettings'); };
        document.getElementById('push-save').onclick = saveSettings;
    }
    function saveSettings() {
        if (settingsSaving) return settingsSaving;
        var panel = document.getElementById('android-push-preferences');
        var button = document.getElementById('push-save'), status = document.getElementById('push-save-status');
        if (!panel || !button || !status || stopped) return Promise.resolve(false);
        var session = settingsSession;
        var preferences = {announcements:document.getElementById('push-announcements').checked ? '1' : '0'};
        ['crops','mentions','kitchen','mailbox','stir','taste','season','mailbox_items','borgen_reminder'].forEach(function (kind) {
            var control = document.getElementById('push-' + kind);
            var iosWorkRow = control && control.closest && control.closest('[data-push-ios-work]');
            if (control && (!iosWorkRow || !iosWorkRow.hidden)) preferences[kind] = control.checked ? '1' : '0';
        });
        var deviceEnabled = document.getElementById('push-device-enabled').checked;
        var controls = settingsControls(), disabled = controls.map(function (control) { return control.disabled; });
        controls.forEach(function (control) { control.disabled = true; });
        button.disabled = true;
        settingsSaving = post('push_preferences', preferences).then(function (result) {
            invitationPending = false;
            if (window.farmMentions) window.farmMentions.setEligibility(result.mention_tracking);
            if (!native) return;
            return nativeCall('configure', {enabled:deviceEnabled,user_id:(config || policyConfig).dataset.userId}).then(function (reply) {
                deviceEdited = false;
                panel.dataset.newSetup = '0';
                showState(reply.state);
                return sync(false, true);
            });
        }).then(function () {
            if (stopped || session !== settingsSession) return false;
            session.firstSetup = false; session.touched = false;
            session.values = settingsValues(); session.baseline = JSON.stringify(session.values);
            status.textContent = 'Notification settings saved.';
            return true;
        }, function (error) {
            status.textContent = error.message;
            return false;
        }).then(function (saved) {
            controls.forEach(function (control, index) { control.disabled = disabled[index]; });
            button.disabled = false; settingsSaving = null;
            updateSettingsGuard();
            return saved;
        });
        return settingsSaving;
    }
    var mailboxReading = false, mailboxReadAgain = false, mailboxReadThrough = '0';
    function mailboxVisible() {
        if (document.hidden || !mailboxNativeActive || (document.hasFocus && !document.hasFocus())) return false;
        var url; try { url = new URL(mainView.url || '/', location.origin + '/'); } catch (ignored) { return false; }
        return url.pathname.split('/').pop() === 'postoffice.php';
    }
    function mailboxViewed() {
        if (!config || !mailboxVisible() || !document.querySelector) return;
        var container = mainView.activePage && mainView.activePage.container;
        var marker = container && container.querySelector ? container.querySelector('.mailbox-items-watermark') : document.querySelector('.view-main .page-on-center .mailbox-items-watermark');
        var through = marker && marker.getAttribute('data-through');
        if (!through || !/^[1-9][0-9]{0,18}$/.test(through) || through === mailboxReadThrough) return;
        if (mailboxReading) { mailboxReadAgain = true; return; }
        mailboxReading = true;
        post('push_mailbox_items_read', {through:through}).then(function () {mailboxReadThrough = through;}, function () {}).then(function () {
            mailboxReading = false;
            if (mailboxReadAgain) {mailboxReadAgain = false;mailboxViewed();}
        });
    }
    window.farmPush = {
        setForeground:function (value) { mailboxNativeActive = value === true; if (mailboxNativeActive) { mailboxViewed(); scheduleInvitation(); } if (window.farmPushToasts) window.farmPushToasts.setForeground(value); },
        mailboxViewed:mailboxViewed,
        alertContext:function () { return {push_state:mailboxLegacyState ? JSON.stringify(mailboxLegacyState) : '',mailbox_visible:mailboxVisible() ? '1' : '0'}; },
        mentionView: function (key) { if (native) nativeCall('mentionView', {room_key:key}).catch(function () {}); },
        requestLegacyPermission: function () { if (native && runtimeMode === 'legacy') nativeCall('legacyPermission').then(function () {return sync();}).catch(function () {}); },
        runtimePolicyActive: function () { return !!policyConfig && runtimeMode !== null; },
        localCropAlarmsEnabled: function () { return localCropAlarms; },
        scheduleCrops: function (header) {
            if (!native || !localCropAlarms || !header) return false;
            try {
                var events = JSON.parse(header);
                if (!Array.isArray(events) || !events.length) return false;
                nativeCall('scheduleCrops', {events: events}).catch(function () {});
                return true;
            } catch (ignored) { return false; }
        },
        sync: function (gameplayChanged) { return sync(gameplayChanged === true).catch(function () {}); },
        detach: function () {
            stopped = true;
            clearAckRetry();
            settingsSession = null; updateSettingsGuard();
            if (invitationTimer !== null) { clearTimeout(invitationTimer); invitationTimer = null; }
            if (window.farmPushToasts) window.farmPushToasts.setForeground(false);
            if (window.farmMentions) window.farmMentions.stop();
            if (!native) return Promise.resolve();
            // Clear native ownership immediately, even if the network is unavailable.
            return nativeCall('status').then(function (reply) {
                return nativeCall('detach').then(function () {
                    if (config) return post('push_detach', {state: registrationState(reply.state)});
                });
            });
        }
    };
    if (native) nativeCall('cropAlarmMode', {enabled: localCropAlarms}).catch(function () {});
    if (native && (config || policyConfig)) setInterval(function () {
        if ((pollCrops || policyConfig) && !document.hidden) sync(false, !!policyConfig).catch(function () {});
    }, policyInterval);
    $$(document).on('pageInit', function (event) {
        updateSettingsLinks();
        if (window.farmPushToasts) window.farmPushToasts.contextChanged();
        if (event.detail.page.name === 'notifications') initSettings();
        updateLegacyControls();
    });
    $$(document).on('pageAfterAnimation', function () {
        if (!settingsActive()) { settingsSession = null; deviceEdited = false; }
        updateSettingsGuard();
        mailboxViewed();
        scheduleInvitation();
        if (window.farmPushToasts) window.farmPushToasts.contextChanged();
    });
    $$(document).on('closed', scheduleInvitation);
    if (native && !config && !policyConfig) nativeCall('detach');
    document.addEventListener('visibilitychange', mailboxViewed);
    document.addEventListener('visibilitychange', scheduleInvitation);
    document.addEventListener('DOMContentLoaded', scheduleInvitation);
    window.addEventListener && window.addEventListener('focus', mailboxViewed);
    window.addEventListener && window.addEventListener('focus', scheduleInvitation);
    var notificationActions = [
        'plantall', 'plantseed', 'harvestall', 'harvest', 'digseed', 'drinkgj', 'usevjuice', 'stopcrops',
        'cookitem', 'cookitemall', 'stirmeal', 'stirmealall', 'tastemeal', 'tastemealall',
        'seasonmeal', 'seasonmealall', 'drinkfp', 'drinkfpall', 'trashmeal', 'cookready', 'cookreadyall',
        'delmessage', 'unreadmessage'
    ];
    if (native && policyConfig && typeof $ !== 'undefined') $(document).ajaxComplete(function (event, xhr, request) {
        if (!request || !request.url) return;
        var url;
        try { url = new URL(request.url, location.origin + '/'); } catch (ignored) { return; }
        if (url.origin === location.origin && url.pathname === '/worker.php'
            && notificationActions.indexOf(url.searchParams.get('go')) !== -1) window.farmPush.sync(true);
    });
    updateSettingsLinks();
    initSettings();
    mailboxViewed();
    sync().catch(function () {});
})();
