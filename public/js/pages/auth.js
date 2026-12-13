export const login = {
  render: () => `
<section class="panel auth">
  <h1>Welcome back</h1>
  <p class="muted">Log in to manage your tickets and bookings.</p>
  <form class="form" data-form="login" novalidate>
    <label>Email<input name="email" type="email" autocomplete="email" placeholder="you@example.com"></label>
    <label>Password<input name="password" type="password" autocomplete="current-password"></label>
    <p class="err" role="alert"></p>
    <button class="btn wide">Log in</button>
  </form>
  <div class="row between" style="margin-top:14px">
    <button class="linkbtn" data-act="forgot">Forgot password?</button>
    <a class="teal-link" href="#/otp">Log in with a code</a>
  </div>
  <p class="muted" style="text-align:center;margin:18px 0 10px">or</p>
  <button class="btn wide" data-act="guest">Continue as guest</button>
  <p style="margin-top:14px">New here? <a class="teal-link" href="#/register">Create an account</a></p>
</section>`,
};

export const register = {
  render: () => `
<section class="panel auth">
  <h1>Create your account</h1>
  <p class="muted">Save tickets, track bookings and check out faster.</p>
  <form class="form" data-form="register" novalidate>
    <label>Full name<input name="name" autocomplete="name" required></label>
    <label>Email<input name="email" type="email" autocomplete="email" required></label>
    <label>Password<input name="password" type="password" autocomplete="new-password" placeholder="8+ characters, with a letter and a number"></label>
    <p class="err" role="alert"></p>
    <button class="btn wide">Sign up</button>
  </form>
  <p style="margin-top:14px">Already have an account? <a class="teal-link" href="#/login">Log in</a></p>
</section>`,
};

export const otp = {
  render: () => `
<section class="panel auth">
  <h1>Log in with a code</h1>
  <p class="muted">We'll send a 6-digit code to your email. It expires in 10 minutes.</p>
  <form class="form" data-form="otp-send" novalidate>
    <label>Email<input name="email" type="email" autocomplete="email" required></label>
    <p class="err" role="alert"></p>
    <button class="btn wide">Send code</button>
  </form>
  <form class="form" data-form="otp-verify" novalidate style="margin-top:18px">
    <label>Email<input name="email" type="email" autocomplete="email" required></label>
    <label>6-digit code<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label>
    <p class="err" role="alert"></p>
    <button class="btn wide">Log in</button>
  </form>
  <p style="margin-top:14px"><a class="teal-link" href="#/login">Back to password login</a></p>
</section>`,
};

export const forgot = {
  render: () => `
<section class="panel auth">
  <h1>Reset password</h1>
  <p class="muted">Enter your email and we'll send a reset link.</p>
  <form class="form" data-form="forgot" novalidate>
    <label>Email<input name="email" type="email" required></label>
    <p class="err" role="alert"></p>
    <button class="btn wide">Send reset link</button>
  </form>
  <p style="margin-top:14px"><a class="teal-link" href="#/login">Back to log in</a></p>
</section>`,
};

export const reset = {
  render: ({ query }) => {
    const token = (query?.get('token') || '').replace(/[^a-f0-9]/gi, '');
    return `
<section class="panel auth">
  <h1>Choose a new password</h1>
  <p class="muted">8+ characters, with at least one letter and one number.</p>
  <form class="form" data-form="reset" novalidate>
    <input type="hidden" name="token" value="${token}">
    <label>New password<input name="password" type="password" autocomplete="new-password" required></label>
    <p class="err" role="alert"></p>
    <button class="btn wide">Set password</button>
  </form>
  <p style="margin-top:14px"><a class="teal-link" href="#/login">Back to log in</a></p>
</section>`;
  },
};
