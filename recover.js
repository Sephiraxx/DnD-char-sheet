'use strict';
(async () => {
  const status = document.getElementById('recovery-status');
  const form = document.getElementById('recovery-form');
  const title = document.getElementById('recovery-title');
  const steps = document.querySelectorAll('.rest-steps li');
  function showStatus(message, state, step = 2) {
    status.textContent = message;
    status.dataset.state = state;
    steps.forEach((item, index) => {
      if (index === step - 1) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
  }
  try {
    const { url, key } = window.CLOUD_CONFIG || {};
    const token = new URLSearchParams(location.hash.slice(1));
    if (!url || !key || token.get('type') !== 'recovery' || !token.has('access_token'))
      throw Error('El enlace no es válido o venció. Pedí uno nuevo desde «Olvidé mi contraseña».');
    const client = supabase.createClient(url, key, {
      auth: {
        storageKey: 'dnd-password-recovery',
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: true,
        flowType: 'implicit',
      },
    });
    const { data, error } = await client.auth.getSession();
    history.replaceState(null, '', location.pathname);
    if (error || !data.session)
      throw Error('El enlace no es válido o venció. Pedí uno nuevo desde «Olvidé mi contraseña».');
    form.hidden = false;
    title.textContent = 'Elegí tu nueva contraseña';
    showStatus('Usá entre 6 y 72 caracteres.', 'ready', 3);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const values = new FormData(form);
      const password = values.get('password');
      if (password !== values.get('again')) {
        showStatus('Las contraseñas no coinciden.', 'error', 3);
        return;
      }
      const button = form.querySelector('button');
      button.disabled = true;
      try {
        const { error } = await client.auth.updateUser({ password });
        if (error) throw error;
        form.reset();
        form.hidden = true;
        title.textContent = 'Contraseña actualizada';
        showStatus('Contraseña cambiada. Volvé a la ficha e iniciá sesión.', 'success', 0);
      } catch (error) {
        showStatus(error.message, 'error', 3);
        button.disabled = false;
      }
    });
  } catch (error) {
    history.replaceState(null, '', location.pathname);
    title.textContent = 'Pedí un enlace de recuperación';
    showStatus(error.message, 'error', 1);
    document.getElementById('recovery-request').hidden = false;
  }
})();
