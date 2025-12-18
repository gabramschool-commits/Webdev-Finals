const API = "http://127.0.0.1:8000";

document.addEventListener("DOMContentLoaded", () => {
  const postBtn = document.getElementById("postBtn");
  const postInput = document.getElementById("postInput");
  const feedContainer = document.getElementById("feedContainer");
  const userId = localStorage.getItem("user_id");

  if (!userId) {
    alert("Please log in first!");
    window.location.href = "login.html";
    return;
  }

  // ---------------- CREATE POST ----------------
  postBtn.addEventListener("click", async () => {
    const content = postInput.value.trim();
    if (!content) return alert("Type something first!");

    try {
      await axios.post(`${API}/posts`, { content, user_id: userId });
      postInput.value = "";
      await loadPosts();
    } catch (err) {
      console.error(err);
      alert("Failed to post.");
    }
  });

  // ---------------- LOAD POSTS ----------------
  async function loadPosts() {
    feedContainer.innerHTML = "";
    try {
      const res = await axios.get(`${API}/posts`, { params: { user_id: userId } });
      res.data.reverse().forEach(post => {
        const div = document.createElement("div");
        div.className = "post";

        div.innerHTML = `
          <div class="post-header">
  <svg class="post-user-icon" viewBox="0 0 24 24">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>

  <div class="post-user-info">
    <strong>${post.username}</strong>
    <small>${new Date(post.created_at).toLocaleString()}</small>
  </div>
</div>


          <p>${post.content}</p>

          <div class="post-actions">
            <button class="action-btn like-btn ${post.user_liked ? "liked" : ""}" data-id="${post.id}">
              <svg class="icon" viewBox="0 0 24 24">
                <path d="M12 21s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 11c0 5.65-7 10-7 10z"/>
              </svg>
              <span class="like-count">${post.likes || 0}</span>
            </button>

            <button class="action-btn share-btn" data-id="${post.id}" ${post.is_shared ? "disabled" : ""}>
              <svg class="icon" viewBox="0 0 24 24">
                <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7"/>
                <path d="M16 6l-4-4-4 4"/>
                <path d="M12 2v14"/>
              </svg>
              <span class="share-count">${post.shares || 0}</span>
            </button>
          </div>

          <div class="comment-box">
            <input type="text" class="comment-input" placeholder="Write a comment..." />
            <button class="send-comment-btn" data-id="${post.id}">Comment</button>

            <div class="comments-list"></div>

            <button class="view-all-comments-btn toggle-comments-btn hidden" data-id="${post.id}">
              Show all comments
            </button>
          </div>
        `;

        feedContainer.appendChild(div);

        loadComments(
          post.id,
          div.querySelector(".comments-list"),
          div.querySelector(".toggle-comments-btn"),
          false
        );
      });
    } catch (err) {
      console.error(err);
    }
  }

  // LOAD COMMENTS 
  async function loadComments(postId, container, toggleBtn, showAll) {
    try {
      const res = await axios.get(`${API}/posts/${postId}/comments`);
      const comments = res.data;

      container.innerHTML = "";

      const visible = showAll ? comments : comments.slice(-3);


      
      visible.forEach(c => {
        const el = document.createElement("div");
        el.className = "comment-item";
        el.innerHTML = `
  <svg class="comment-icon" viewBox="0 0 24 24">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>       
  </svg>
  <div class="comment-text">
    <strong>${c.username || "Anonymous"}</strong>: ${c.content}
  </div>
`;
;

        container.appendChild(el);
      });

      if (comments.length > 3) {
        toggleBtn.classList.remove("hidden");
        toggleBtn.textContent = showAll ? "Hide comments" : "Show all comments";
        toggleBtn.dataset.state = showAll ? "all" : "collapsed";
      } else {
        toggleBtn.classList.add("hidden");
      }
    } catch (err) {
      console.error(err);
    }
  }

  // FEED BUTTON EVENTS 
  feedContainer.addEventListener("click", async (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    const postId = btn.dataset.id;
    const postEl = btn.closest(".post");

    //Like 
    if (btn.classList.contains("like-btn")) {
      try {
        const res = await axios.post(
          `${API}/posts/${postId}/like`,
          null,
          { params: { user_id: userId } }
        );
        const count = btn.querySelector(".like-count");
        count.textContent = res.data.liked
          ? parseInt(count.textContent) + 1
          : parseInt(count.textContent) - 1;
        btn.classList.toggle("liked", res.data.liked);
      } catch (err) {
        console.error(err);
      }
    }



    // Send Comment
    if (btn.classList.contains("send-comment-btn")) {
      const input = postEl.querySelector(".comment-input");
      const content = input.value.trim();
      if (!content) return;

      try {
        await axios.post(`${API}/posts/${postId}/comments`, {
          user_id: userId,
          content
        });

        input.value = "";

        loadComments(
          postId,
          postEl.querySelector(".comments-list"),
          postEl.querySelector(".toggle-comments-btn"),
          false
        );
      } catch (err) {
        console.error(err);
      }
    }

    // -------- Show / Hide Comments --------
    if (btn.classList.contains("toggle-comments-btn")) {
      const showAll = btn.dataset.state !== "all";

      loadComments(
        postId,
        postEl.querySelector(".comments-list"),
        btn,
        showAll
      );
    }
  });

  loadPosts();
});
