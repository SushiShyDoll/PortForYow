/* ==========================================================================
   PortForYow — Login & Sign Up Controller (Email/Password + Google OAuth)
   ========================================================================== */
(() => {
  const mode = document.body.dataset.authPage || "login"; // "login" | "signup"
  const PFAuth = window.PFAuth;
  if (!PFAuth) return;

  const params = new URLSearchParams(window.location.search);
  const nextPath = PFAuth.sanitizeNextPath(params.get("next"), "portfolios.html");
  const isResetFlow = params.get("reset") === "1";

  // Propagate ?next= between login.html and signup.html links
  document.querySelectorAll("[data-auth-switch]").forEach((link) => {
    const base = link.getAttribute("href");
    if (base && params.get("next")) {
      link.setAttribute("href", `${base}?next=${encodeURIComponent(nextPath)}`);
    }
  });

  const alertBox = document.getElementById("authAlert");
  const meyuEl = document.getElementById("authMeyu");
  const meyuSpeech = document.getElementById("authMeyuSpeech");
  const googleBtn = document.getElementById("googleAuthBtn");

  window.MeyuMascot?.preload(["welcome", "thinking", "celebrating", "confused", "presenting", "encouraging"]);

  function setMeyu(pose, text, animation) {
    if (meyuEl && typeof meyuEl.setPose === "function") {
      meyuEl.setPose(pose, animation ? { animation } : undefined);
    }
    if (meyuSpeech && text) {
      meyuSpeech.textContent = text;
    }
  }

  function showAlert(type, message) {
    if (!alertBox) return;
    alertBox.hidden = false;
    alertBox.className = `auth-alert is-${type}`;
    alertBox.textContent = message;
  }

  function clearAlert() {
    if (!alertBox) return;
    alertBox.hidden = true;
    alertBox.textContent = "";
  }

  function setButtonLoading(btn, loading, label) {
    if (!btn) return;
    if (loading) {
      btn.dataset.originalHtml = btn.dataset.originalHtml || btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${PFAuth.escapeHtml(label)}</span>`;
    } else {
      btn.disabled = false;
      if (btn.dataset.originalHtml) {
        btn.innerHTML = btn.dataset.originalHtml;
      }
    }
  }

  // Show OAuth error returned in URL hash/query if any
  const urlError =
    params.get("error_description") ||
    params.get("error") ||
    new URLSearchParams(window.location.hash.replace(/^#/, "")).get("error_description");
  if (urlError) {
    showAlert("error", PFAuth.friendlyAuthError(urlError));
    setMeyu("confused", "Something interrupted sign-in. Let's try again.");
  }

  // Password visibility toggles
  document.querySelectorAll("[data-toggle-pw]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.togglePw;
      const input = document.getElementById(targetId);
      if (!input) return;
      const showing = input.type === "text";
      input.type = showing ? "password" : "text";
      btn.textContent = showing ? "Show" : "Hide";
      btn.setAttribute("aria-pressed", String(!showing));
    });
  });

  // Google OAuth Sign-In / Sign-Up
  if (googleBtn) {
    googleBtn.addEventListener("click", async () => {
      clearAlert();
      setButtonLoading(googleBtn, true, "Connecting to Google...");
      setMeyu("thinking", "Opening Google so you can pick your account...");
      try {
        await PFAuth.signInWithGoogle(nextPath);
      } catch (err) {
        setButtonLoading(googleBtn, false);
        showAlert("error", PFAuth.friendlyAuthError(err));
        setMeyu("confused", "Couldn't launch Google sign-in right now.");
      }
    });
  }

  // Check existing session (unless finishing a password reset link)
  (async () => {
    if (isResetFlow) return;
    const session = await PFAuth.getSession();
    if (session?.user) {
      window.location.replace(nextPath);
    }
  })();

  /* ========================================================================
     LOGIN PAGE LOGIC
     ======================================================================== */
  if (mode === "login") {
    const loginForm = document.getElementById("loginForm");
    const loginSubmitBtn = document.getElementById("loginSubmitBtn");
    const emailInput = document.getElementById("loginEmail");
    const passwordInput = document.getElementById("loginPassword");

    const forgotToggleBtn = document.getElementById("forgotPasswordBtn");
    const forgotPanel = document.getElementById("forgotPanel");
    const forgotForm = document.getElementById("forgotForm");
    const forgotEmailInput = document.getElementById("forgotEmail");
    const forgotSubmitBtn = document.getElementById("forgotSubmitBtn");
    const backToLoginBtn = document.getElementById("backToLoginBtn");

    const resetPasswordPanel = document.getElementById("resetPasswordPanel");
    const resetPasswordForm = document.getElementById("resetPasswordForm");
    const newPasswordInput = document.getElementById("newPassword");
    const resetPasswordSubmitBtn = document.getElementById("resetPasswordSubmitBtn");

    const primaryLoginSection = document.getElementById("primaryLoginSection");

    // Detect Supabase PASSWORD_RECOVERY event when returning from reset link
    PFAuth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" && resetPasswordPanel && primaryLoginSection) {
        primaryLoginSection.hidden = true;
        if (forgotPanel) forgotPanel.hidden = true;
        resetPasswordPanel.hidden = false;
        showAlert("info", "Choose a new password for your PortForYow account.");
        setMeyu("encouraging", "Set a fresh password and you'll be right back in!");
      }
    });

    if (forgotToggleBtn && forgotPanel && primaryLoginSection) {
      forgotToggleBtn.addEventListener("click", () => {
        clearAlert();
        primaryLoginSection.hidden = true;
        forgotPanel.hidden = false;
        if (forgotEmailInput && emailInput?.value) {
          forgotEmailInput.value = emailInput.value;
        }
        forgotEmailInput?.focus();
        setMeyu("encouraging", "No worries — we'll email you a quick recovery link.");
      });
    }

    if (backToLoginBtn && forgotPanel && primaryLoginSection) {
      backToLoginBtn.addEventListener("click", () => {
        clearAlert();
        forgotPanel.hidden = true;
        primaryLoginSection.hidden = false;
        setMeyu("welcome", "Welcome back! Ready to work on Your PortForYows.");
      });
    }

    if (forgotForm) {
      forgotForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearAlert();
        const email = forgotEmailInput?.value.trim();
        if (!email) {
          showAlert("error", "Please enter the email address associated with your account.");
          return;
        }
        setButtonLoading(forgotSubmitBtn, true, "Sending link...");
        setMeyu("thinking", "Sending your password reset email...");
        try {
          await PFAuth.resetPassword(email);
          showAlert("success", `Password reset link sent to ${email}. Check your inbox and spam folder.`);
          setMeyu("presenting", "Check your inbox for the reset link!");
        } catch (err) {
          showAlert("error", PFAuth.friendlyAuthError(err));
          setMeyu("confused", "Couldn't send that reset link.");
        } finally {
          setButtonLoading(forgotSubmitBtn, false);
        }
      });
    }

    if (resetPasswordForm) {
      resetPasswordForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearAlert();
        const pw = newPasswordInput?.value || "";
        if (pw.length < 6) {
          showAlert("error", "New password must be at least 6 characters.");
          return;
        }
        setButtonLoading(resetPasswordSubmitBtn, true, "Updating password...");
        try {
          await PFAuth.updatePassword(pw);
          showAlert("success", "Password updated! Taking you to Your PortForYows...");
          setMeyu("celebrating", "All set! Redirecting you now...", "celebrate");
          setTimeout(() => {
            window.location.replace(nextPath);
          }, 900);
        } catch (err) {
          setButtonLoading(resetPasswordSubmitBtn, false);
          showAlert("error", PFAuth.friendlyAuthError(err));
          setMeyu("confused", "Couldn't update your password.");
        }
      });
    }

    if (loginForm) {
      loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearAlert();

        const email = emailInput?.value.trim() || "";
        const password = passwordInput?.value || "";

        if (!email || !password) {
          showAlert("error", "Please enter both your email and password.");
          setMeyu("confused", "Both email and password are needed to sign in.");
          return;
        }

        setButtonLoading(loginSubmitBtn, true, "Signing in...");
        setMeyu("thinking", "Checking your credentials...");

        try {
          await PFAuth.signInWithEmail({ email, password });
          showAlert("success", "Signed in! Opening Your PortForYows...");
          setMeyu("celebrating", "Welcome back! Let's open Your PortForYows.", "celebrate");
          setTimeout(() => {
            window.location.replace(nextPath);
          }, 550);
        } catch (err) {
          setButtonLoading(loginSubmitBtn, false);
          showAlert("error", PFAuth.friendlyAuthError(err));
          setMeyu("confused", "Those credentials didn't match. Want to try again?");
        }
      });
    }
  }

  /* ========================================================================
     SIGN UP PAGE LOGIC
     ======================================================================== */
  if (mode === "signup") {
    const signupForm = document.getElementById("signupForm");
    const signupSubmitBtn = document.getElementById("signupSubmitBtn");
    const nameInput = document.getElementById("signupName");
    const emailInput = document.getElementById("signupEmail");
    const passwordInput = document.getElementById("signupPassword");
    const confirmInput = document.getElementById("signupConfirm");
    const pwStrength = document.getElementById("pwStrength");
    const pwHint = document.getElementById("pwHint");
    const primarySignupSection = document.getElementById("primarySignupSection");
    const verifyCard = document.getElementById("verifyCard");
    const verifyEmailDisplay = document.getElementById("verifyEmailDisplay");
    const resendEmailBtn = document.getElementById("resendEmailBtn");

    let pendingEmail = "";

    function scorePassword(pw) {
      if (!pw) return { level: 0, text: "Use at least 8 characters with letters & numbers" };
      let score = 0;
      if (pw.length >= 6) score++;
      if (pw.length >= 10) score++;
      if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
      if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score++;
      const level = Math.max(1, Math.min(4, score));
      const labels = [
        "Use at least 8 characters with letters & numbers",
        "Weak — add more characters or numbers",
        "Fair — a capital letter or symbol makes it stronger",
        "Good password",
        "Strong password",
      ];
      return { level, text: labels[level] };
    }

    if (passwordInput && pwStrength && pwHint) {
      passwordInput.addEventListener("input", () => {
        const { level, text } = scorePassword(passwordInput.value);
        pwStrength.dataset.level = String(level);
        pwHint.textContent = text;
      });
    }

    if (resendEmailBtn) {
      resendEmailBtn.addEventListener("click", async () => {
        if (!pendingEmail) return;
        clearAlert();
        setButtonLoading(resendEmailBtn, true, "Resending...");
        try {
          await PFAuth.resendSignupEmail(pendingEmail);
          showAlert("success", `Verification link re-sent to ${pendingEmail}.`);
        } catch (err) {
          showAlert("error", PFAuth.friendlyAuthError(err));
        } finally {
          setButtonLoading(resendEmailBtn, false);
        }
      });
    }

    if (signupForm) {
      signupForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearAlert();

        const fullName = nameInput?.value.trim() || "";
        const email = emailInput?.value.trim() || "";
        const password = passwordInput?.value || "";
        const confirm = confirmInput?.value || "";

        if (!fullName) {
          showAlert("error", "Please enter your name so Meyu knows what to call you.");
          nameInput?.focus();
          return;
        }
        if (!email) {
          showAlert("error", "Please enter a valid email address.");
          emailInput?.focus();
          return;
        }
        if (password.length < 6) {
          showAlert("error", "Password must be at least 6 characters long.");
          passwordInput?.focus();
          return;
        }
        if (password !== confirm) {
          showAlert("error", "Passwords do not match. Please double-check both fields.");
          confirmInput?.focus();
          setMeyu("confused", "Oops! Your two password fields don't match.");
          return;
        }

        setButtonLoading(signupSubmitBtn, true, "Creating account...");
        setMeyu("thinking", "Setting up your PortForYow studio account...");

        try {
          const data = await PFAuth.signUpWithEmail({ email, password, fullName });
          pendingEmail = email;

          if (data?.session) {
            showAlert("success", "Account created! Taking you to Your PortForYows...");
            setMeyu("celebrating", `Welcome aboard, ${fullName}! Let's build your first PortForYow.`, "celebrate");
            setTimeout(() => {
              window.location.replace(nextPath);
            }, 650);
          } else {
            // Email confirmation enabled in Supabase Auth
            if (primarySignupSection) primarySignupSection.hidden = true;
            if (verifyCard) verifyCard.hidden = false;
            if (verifyEmailDisplay) verifyEmailDisplay.textContent = email;
            setMeyu("presenting", "Almost there! Confirm your email to unlock Your PortForYows.");
          }
        } catch (err) {
          setButtonLoading(signupSubmitBtn, false);
          showAlert("error", PFAuth.friendlyAuthError(err));
          setMeyu("confused", "Couldn't create that account yet.");
        }
      });
    }
  }
})();
