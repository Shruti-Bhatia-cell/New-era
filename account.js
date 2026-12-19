const accountDialog = $('#account')
const accountForm = $('#account-form')
const accountStatus = $('#account-status')
const saveStatus = $('#save-status')
const retrySave = $('#retry-save')
const {url, publishableKey} = window.daydotAuthConfig
let client, workspace, authBusy = false, creatingAccount = false, loadNumber = 0

function updateAccount() {
 const label = workspace ? 'Account' : 'Log in'
 const button = $('#account-button')
 button.setAttribute('aria-label', label)
 button.querySelector('span').textContent = label
 $('#account-title').textContent = workspace ? 'Your account' : creatingAccount ? 'Create account' : 'Log in'
 $('#account-email').hidden = !workspace
 $('#account-email').textContent = workspace?.email ?? ''
 $('#sign-out').hidden = !workspace
 accountForm.hidden = !client || Boolean(workspace)
 accountForm.elements.password.autocomplete = creatingAccount ? 'new-password' : 'current-password'
 $('#submit-auth').textContent = creatingAccount ? 'Create account' : 'Log in'
 $('#switch-auth').textContent = creatingAccount ? 'Back to log in' : 'Create account'
 for (const control of [...accountForm.elements, $('#sign-out')]) control.disabled = authBusy
}

function showDemo() {
 workspace = undefined
 saveStatus.textContent = ''
 retrySave.hidden = true
 calendar.close()
 summary.close()
 showTaskList(null, true)
 updateAccount()
}

async function loadWorkspace(user) {
 const request = ++loadNumber
 const {data, error} = await client.from('daydot_workspaces')
  .select('snapshot, revision').eq('user_id', user.id).maybeSingle()
 if (request !== loadNumber) return false
 if (error) {
  showDemo()
  accountStatus.textContent = 'Could not open your lists. Please try logging in again.'
  return false
 }
 today = dateKey()
 workspace = {id: user.id, email: user.email, revision: data?.revision, saved: JSON.stringify(makeState(data?.snapshot))}
 updateAccount()
 showTaskList(data?.snapshot, false)
 return true
}

function queueSave() {
 if (!workspace) return
 const record = workspace
 record.latest = JSON.stringify(state)
 if (record.latest === record.saved || record.pending || record.failed) return
 record.pending = syncWorkspace(record)
}

async function syncWorkspace(record) {
 saveStatus.textContent = 'Saving…'
 try {
  while (workspace === record && record.latest !== record.saved) {
   const {snapshot, revision} = record.attempt ??= {snapshot: record.latest, revision: crypto.randomUUID()}
   const row = {snapshot: JSON.parse(snapshot), revision}
   const table = client.from('daydot_workspaces')
   const query = record.revision
    ? table.update(row).eq('user_id', record.id).eq('revision', record.revision)
    : table.insert({...row, user_id: record.id})
   const {data, error} = await query.select('revision').maybeSingle()
   if (workspace !== record) return
   if (error || !data) {
    // A dropped response can leave the write committed. Check before retrying.
    const check = await client.from('daydot_workspaces').select('revision')
     .eq('user_id', record.id).maybeSingle()
    if (workspace !== record) return
    if (check.error || check.data?.revision !== revision) {
     record.conflict = !check.error && check.data?.revision !== record.revision
     throw new Error('Unable to save workspace')
    }
    record.revision = check.data.revision
   } else {
    record.revision = data.revision
   }
   record.saved = snapshot
   record.attempt = undefined
  }
  if (workspace === record) saveStatus.textContent = 'Saved'
 } catch {
  if (workspace !== record) return
  record.failed = true
  saveStatus.textContent = record.conflict
   ? 'Your lists changed on another device. Changes on this page are unsaved.'
   : 'Changes are unsaved.'
  retrySave.hidden = Boolean(record.conflict)
 } finally {
  record.pending = undefined
 }
}

saveTasks = queueSave
retrySave.onclick = () => {
 retrySave.hidden = true
 workspace.failed = false
 queueSave()
}
window.addEventListener('online', () => {
 if (workspace?.failed && !workspace.conflict) retrySave.click()
})
window.addEventListener('beforeunload', event => {
 if (workspace && workspace.latest !== workspace.saved) {
  event.preventDefault()
  event.returnValue = ''
 }
})

$('#account-button').onclick = () => {
 updateAccount()
 accountDialog.showModal()
}
$('#close-account').onclick = () => accountDialog.close()
$('#switch-auth').onclick = () => {
 creatingAccount = !creatingAccount
 accountStatus.textContent = ''
 updateAccount()
}
accountForm.onsubmit = async event => {
 event.preventDefault()
 if (authBusy || !client) return
 const credentials = {email: accountForm.elements.email.value.trim(), password: accountForm.elements.password.value}
 authBusy = true
 updateAccount()
 accountStatus.textContent = creatingAccount ? 'Creating your account…' : 'Logging in…'
 try {
  const redirect = new URL(location.pathname, location.origin).href
  const {data, error} = creatingAccount
   ? await client.auth.signUp({...credentials, options: {emailRedirectTo: redirect}})
   : await client.auth.signInWithPassword(credentials)
  if (error) {
   accountStatus.textContent = creatingAccount ? 'Could not create the account. ' + error.message : 'Could not log in. Check your email and password.'
  } else if (!data.session) {
   accountStatus.textContent = 'Check your email for a confirmation link.'
  } else if (await loadWorkspace(data.session.user)) {
   accountStatus.textContent = ''
   accountDialog.close()
  }
 } catch {
  accountStatus.textContent = 'Could not connect. Please try again.'
 } finally {
  authBusy = false
  accountForm.elements.password.value = ''
  updateAccount()
 }
}

$('#sign-out').onclick = async () => {
 if (authBusy || !workspace) return
 authBusy = true
 updateAccount()
 try {
  const record = workspace
  await record.pending
  if (record.latest !== record.saved && !record.conflict) {
   accountStatus.textContent = 'Your changes are unsaved. Retry saving before you sign out.'
   return
  }
  if (record.conflict && !window.confirm('Sign out and discard the unsaved changes on this page?')) return
  const {error} = await client.auth.signOut({scope:'local'})
  if (error) throw error
  if (workspace) showDemo()
  accountStatus.textContent = ''
  accountDialog.close()
 } catch {
  accountStatus.textContent = 'Could not sign out. Please try again.'
 } finally {
  authBusy = false
  updateAccount()
 }
}

async function startAccounts() {
 accountStatus.textContent = 'The showcase is available now. Account sign-in is awaiting setup.'
 if (!/^https:\/\/[^/]+\.supabase\.co\/?$/.test(url) || !publishableKey.startsWith('sb_publishable_')) return
 authBusy = true
 accountStatus.textContent = 'Connecting to accounts…'
 try {
  await new Promise((resolve, reject) => {
   const script = document.createElement('script')
   script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1'
   script.onload = resolve
   script.onerror = reject
   document.head.append(script)
  })
  client = window.supabase.createClient(url, publishableKey, {
   auth: {flowType:'pkce'}
  })
  client.auth.onAuthStateChange((event, session) => {
   if (event === 'SIGNED_OUT' || (workspace && session && workspace.id !== session.user.id)) {
    ++loadNumber
    showDemo()
   }
   if (event === 'SIGNED_IN' && session && !authBusy && !workspace) {
    setTimeout(() => {
     if (!authBusy && !workspace) loadWorkspace(session.user)
    }, 0)
   }
  })
  const {data, error} = await client.auth.getSession()
  if (error) throw error
  accountStatus.textContent = ''
  if (data.session) await loadWorkspace(data.session.user)
 } catch {
  accountStatus.textContent = 'Could not connect to accounts. Please try again later.'
 } finally {
  authBusy = false
  updateAccount()
 }
}

startAccounts()
