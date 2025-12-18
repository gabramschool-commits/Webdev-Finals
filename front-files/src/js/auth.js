const API = "http://127.0.0.1:8000";

document.addEventListener("DOMContentLoaded", () => {

  // LOGIN 
  const loginBtn = document.getElementById("loginBtn");
  if (loginBtn) {
    loginBtn.addEventListener("click", async () => {
      const username = document.getElementById("username").value.trim();
      const password = document.getElementById("password").value.trim();

      if (!username || !password) {
        alert("Fill in all fields.");
        return;
      }

      try {
        const res = await axios.post(`${API}/login`, { username, password });

        localStorage.setItem("user_id", res.data.user_id);
        localStorage.setItem("username", res.data.username);

        window.location.href = "feed.html";
      } catch (err) {
        alert(err.response?.data?.detail || "Login failed");
      }
    });
  }

  // SIGNUP 
  const signupBtn = document.getElementById("signupBtn");
  if (signupBtn) {
    signupBtn.addEventListener("click", async () => {
      const username = document.getElementById("newUser").value.trim();
      const password = document.getElementById("newPass").value.trim();

      if (!username || !password) {
        alert("Fill in all fields.");
        return;
      }

      try {
        await axios.post(`${API}/signup`, { username, password });
        alert("Registered! You can now log in.");
        window.location.href = "login.html";
      } catch (err) {
        alert(err.response?.data?.detail || "Username already exists.");
      }
    });
  }

});
