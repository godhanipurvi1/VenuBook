export const login = {
  render: () => `
<section class="panel auth">
  <h1>Welcome back</h1>
  <p class="muted">Log in to manage your tickets and bookings.</p>
  <form class="form" data-form="login" novalidate>
    <label>Email<input name="email" type="email" autocomplete="email" placeholder="you@example.com"></label>
    <label>Password<input name="password" type="password" autocomplete="current-password" placeholder="At least 8 characters"></label>
    <p class="err" role="alert"></p>
    <button class="btn wide">Log in</button>
  </form>
  <div class="row between" style="margin-top:14px">
    <button class="linkbtn" data-act="forgot">Forgot password?</button>
    <a class="teal-link" href="#/register">Create an account</a>
  </div>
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
    <label>Password<input name="password" type="password" autocomplete="new-password" placeholder="At least 8 characters"></label>
    <p class="err" role="alert"></p>
    <button class="btn wide">Sign up</button>
  </form>
  <p style="margin-top:14px">Already have an account? <a class="teal-link" href="#/login">Log in</a></p>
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