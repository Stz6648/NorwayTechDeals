// 挪威头条「餐馆买卖」前端：读取 /api/ads，发布、留言、修改、续期、删除
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var API = "/api/ads";
  var all = [];
  var LB = document.getElementById("adlist"), BOARD = (LB && LB.getAttribute("data-board")) || "canting", OPEN = !LB || LB.getAttribute("data-open") !== "0", MEDIA = !!LB && LB.getAttribute("data-media") === "1";
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function post(body) {
    return fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.assign({ board: BOARD }, body)) })
      .then(function (r) { return r.json().catch(function () { return { error: "服务器没有响应" }; }).then(function (d) { if (!r.ok || d.error) throw new Error(d.error || "出错了"); return d; }); });
  }
  function cnDate(d) { var p = String(d || "").split("-"); return p.length === 3 ? (+p[0]) + "年" + (+p[1]) + "月" + (+p[2]) + "日" : d; }
  function msg(box, text, ok) { box.textContent = text; box.className = "fmsg " + (ok ? "ok" : "bad"); }

  // 照片在手机上先缩小再上传（最长边1200像素，JPEG）
  function shrink(file) {
    return new Promise(function (res, rej) {
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, 1200 / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        var q = 0.8, d = c.toDataURL("image/jpeg", q);
        while (d.length > 650000 && q > 0.4) { q -= 0.1; d = c.toDataURL("image/jpeg", q); }
        res(d);
      };
      img.onerror = function () { rej(new Error("有一张照片打不开，请换一张")); };
      img.src = u;
    });
  }

  function card(a, noMsg) {
    var c = el("div", "ad"); c.id = "ad-" + a.id;
    if (a.title) { var h = el("h3"); if (a.kind) h.appendChild(el("span", "adt", a.kind)); h.appendChild(document.createTextNode(a.title)); c.appendChild(h); }
    String(a.desc || "").split(/\n+/).forEach(function (t) { if (t.trim()) c.appendChild(el("p", "", t)); });
    if (a.photos) {
      var g = el("div", "adimg");
      for (var i = 0; i < a.photos; i++) { var l = el("a"); l.href = API + "?img=" + a.id + "&n=" + i; l.target = "_blank"; var im = el("img"); im.src = l.href; im.loading = "lazy"; im.alt = "照片"; l.appendChild(im); g.appendChild(l); }
      c.appendChild(g);
    }
    if (a.video && /^https:\/\//.test(a.video)) { var v = el("a", "btn2 sm", "▶ 在抖音看视频"); v.href = a.video; v.target = "_blank"; v.rel = "noopener nofollow ugc"; c.appendChild(v); }
    c.appendChild(el("div", "meta", MEDIA ? (a.nick || "网友") + " · " + cnDate(a.date) : (OPEN ? (a.country || "挪威") : (a.author || "")) + " · " + cnDate(a.date)));
    if (!noMsg && OPEN && !MEDIA) {
      var b = el("button", "btn2 sm", "联系卖家"); b.type = "button"; c.appendChild(b);
      b.onclick = function () {
        b.hidden = true;
        var f = el("form", "fgrid fbox");
        f.innerHTML = '<label class="full">留言<textarea name="text" rows="4" maxlength="1000" required></textarea></label><label class="full">您的电话或邮箱<input name="from" maxlength="100" required></label><div class="full"><button type="submit" class="btn">发送</button></div><p class="full fmsg"></p>';
        f.onsubmit = function (e) {
          e.preventDefault(); var m = f.querySelector(".fmsg");
          post({ action: "message", id: a.id, text: f.elements.text.value, from: f.elements.from.value }).then(function () { f.innerHTML = ""; f.appendChild(el("p", "fmsg ok", "已发送，卖家会联系您。")); }).catch(function (err) { msg(m, err.message, false); });
        };
        c.appendChild(f);
      };
    }
    return c;
  }

  function render() {
    var box = $("adlist"); if (!box) return;
    box.innerHTML = "";
    if (!all.length) { box.appendChild(el("p", "empty", MEDIA ? "还没有内容，欢迎发第一条！" : OPEN ? "目前还没有广告。" : "还没有内容。")); return; }
    var kinds = LB.getAttribute("data-kinds");
    if (kinds) {
      kinds.split(",").reverse().forEach(function (k) {
        var xs = all.filter(function (a) { return (a.kind || "") === k; }); if (!xs.length) return;
        box.appendChild(el("div", "bt", k === "历届会长" ? "历届会长介绍" : k));
        xs.forEach(function (a) { box.appendChild(card(a)); });
      });
    } else all.forEach(function (a) { box.appendChild(card(a)); });
    if (location.hash.indexOf("#ad-") === 0) { var t = document.getElementById(location.hash.slice(1)); if (t) { t.classList.add("hl"); t.scrollIntoView(); } }
  }

  function load() {
    return fetch(API + "?board=" + BOARD, { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
      if (d.error) throw new Error(d.error);
      all = d.ads || [];
      render();
      var side = $("sideads");
      if (side) {
        side.innerHTML = "";
        if (!all.length) side.appendChild(el("p", "empty", "目前还没有广告。"));
        all.slice(0, 4).forEach(function (a) { var first = String(a.desc || "").split("\n")[0]; var l = el("a", "", first.length > 40 ? first.slice(0, 40) + "…" : first); l.href = "canting.html#ad-" + a.id; side.appendChild(l); });
      }
    }).catch(function (e) {
      var box = $("adlist"); if (box) { box.innerHTML = ""; box.appendChild(el("p", "empty", e.message && /准备/.test(e.message) ? e.message : "广告暂时读不出来，请稍后刷新。")); }
      var side = $("sideads"); if (side) side.innerHTML = "";
    });
  }

  function formData(f) {
    var o = {}; ["desc", "country", "contact", "website", "title", "kind", "poster", "ppw", "nick", "video"].forEach(function (k) { if (f.elements[k]) o[k] = f.elements[k].value; }); return o;
  }

  function init() {
    if (!$("adlist")) { load(); return; }
    // 切换面板
    [].forEach.call(document.querySelectorAll("[data-show]"), function (b) {
      b.onclick = function () { var id = b.getAttribute("data-show"); ["postbox", "managebox"].forEach(function (x) { $(x).hidden = x !== id || !$(x).hidden; }); if (!$(id).hidden) $(id).scrollIntoView({ behavior: "smooth" }); };
    });
    // 指定栏目没有发布按钮，发布人用 栏目地址#fabu 打开发布表格
    if (!OPEN && (location.hash === "#fabu" || location.hash === "#admin")) $("postbox").hidden = false;
    // 发布
    $("postform").onsubmit = function (e) {
      e.preventDefault(); var f = e.target, m = $("postmsg"), d = formData(f); d.action = "create";
      var files = [].slice.call(f.elements.photos.files || []);
      if (files.length > 5) return msg(m, "照片最多5张", false);
      var btn = f.querySelector("button[type=submit]"); btn.disabled = true; msg(m, files.length ? "正在上传照片…" : "正在发布…", true);
      Promise.all(files.map(shrink)).then(function (ps) { d.photos = ps; return post(d); }).then(function (r) {
        msg(m, MEDIA ? "发布成功！编号 " + r.id + "，管理密码 " + r.password + "。请记下来，以后想删除要用。" : OPEN ? "发布成功！广告编号 " + r.id + "，管理密码 " + r.password + "。请记下来，以后看留言、修改或删除要用。" : "发布成功！", true);
        f.reset(); load().then(function () { location.hash = "ad-" + r.id; render(); });
      }).catch(function (err) { msg(m, err.message, false); }).then(function () { btn.disabled = false; });
    };
    // 管理我的广告
    var mf = $("manageform"), mm = $("managemsg");
    if (mf) {
    function cred() { return { id: mf.elements.id.value.trim(), password: mf.elements.password.value }; }
    if ($("mget")) $("mget").onclick = function () {
      var c = cred(); c.action = "get";
      post(c).then(function (r) {
        var a = r.ad, ef = $("editform"); ef.hidden = false;
        ef.elements.desc.value = a.desc || ""; ef.elements.country.value = a.country || "挪威"; ef.elements.contact.value = a.contact || "";
        var ml = $("mymsgs"); ml.innerHTML = "";
        ml.appendChild(el("div", "bt", "收到的留言（" + r.messages.length + "）"));
        if (!r.messages.length) ml.appendChild(el("p", "empty", "还没有人留言。"));
        r.messages.slice().reverse().forEach(function (x) { var d = el("div", "ad"); d.appendChild(el("p", "", x.text)); d.appendChild(el("div", "meta", "联系方式：" + x.from + " · " + cnDate(x.date))); ml.appendChild(d); });
        msg(mm, "已读取广告 " + a.id + "，有效至 " + cnDate(a.expires) + "。", true);
      }).catch(function (err) { msg(mm, err.message, false); });
    };
    if ($("mrenew")) $("mrenew").onclick = function () { var c = cred(); c.action = "renew"; post(c).then(function (r) { msg(mm, "已续期，新的有效期到 " + cnDate(r.expires) + "，广告也排到前面了。", true); load(); }).catch(function (err) { msg(mm, err.message, false); }); };
    $("mdel").onclick = function () { if (!confirm(MEDIA ? "确定删除这条？删除后不能恢复。" : "确定删除这条广告？删除后不能恢复。")) return; var c = cred(); c.action = "delete"; post(c).then(function () { msg(mm, MEDIA ? "已删除。" : "广告已删除。", true); if ($("editform")) $("editform").hidden = true; $("mymsgs").innerHTML = ""; load(); }).catch(function (err) { msg(mm, err.message, false); }); };
    if ($("editform")) $("editform").onsubmit = function (e) {
      e.preventDefault(); var d = formData(e.target), c = cred(); d.id = c.id; d.password = c.password; d.action = "update";
      post(d).then(function () { msg(mm, "修改已保存。", true); load(); }).catch(function (err) { msg(mm, err.message, false); });
    };
    }
    // 管理员（栏目页地址后面加 #admin）
    if (location.hash === "#admin") {
      var ab = $("adminbox"); ab.hidden = false;
      $("aload").onclick = function () {
        post({ action: "admin_list", password: $("apw").value }).then(function (r) {
          var list = $("alist"); list.innerHTML = "";
          list.appendChild(el("p", "meta", "共 " + r.ads.length + " 条（含已过期未清理的）"));
          if ($("plist")) loadPosters();
          r.ads.forEach(function (a) {
            var row = el("div", "ad"); row.appendChild(card(a, true));
            row.appendChild(el("p", "meta", "编号 " + a.id + " · 卖家联系方式：" + (a.contact || "没填") + (a.expired ? " · 已过期" : "")));
            (a.messages || []).forEach(function (x) { row.appendChild(el("p", "meta", "留言：" + x.text + "（" + x.from + "，" + cnDate(x.date) + "）")); });
            var b = el("button", "btn2", "删除这条"); b.type = "button";
            b.onclick = function () { if (!confirm("删除广告 " + a.id + "？")) return; post({ action: "admin_delete", id: a.id, password: $("apw").value }).then(function () { row.remove(); load(); }).catch(function (err) { alert(err.message); }); };
            row.appendChild(b); list.appendChild(row);
          });
        }).catch(function (err) { alert(err.message); });
      };
    }
    function loadPosters() {
      post({ action: "admin_posters", password: $("apw").value }).then(function (r) {
        var pl = $("plist"); pl.innerHTML = "";
        pl.appendChild(el("p", "meta", r.posters.length ? "现在能发布的人：" : "还没有指定发布人。"));
        r.posters.forEach(function (n) { var row = el("p", "", n + " "); var d = el("button", "btn2 sm", "取消他发布"); d.type = "button"; d.onclick = function () { if (!confirm("取消 " + n + " 的发布权限？")) return; post({ action: "admin_poster_del", name: n, password: $("apw").value }).then(loadPosters); }; row.appendChild(d); pl.appendChild(row); });
      }).catch(function (err) { alert(err.message); });
    }
    if ($("padd")) $("padd").onclick = function () {
      post({ action: "admin_poster_add", name: $("pname").value, password: $("apw").value }).then(function (r) {
        alert("已添加发布人：" + r.name + "\n密码：" + r.password + "\n请把名字和密码发给他，发布时要填。");
        $("pname").value = ""; loadPosters();
      }).catch(function (err) { alert(err.message); });
    };
    load();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
