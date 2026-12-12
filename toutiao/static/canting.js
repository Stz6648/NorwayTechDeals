// 挪威头条「餐馆买卖」前端：读取 /api/ads，客户自己登广告、修改、续期、删除
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var API = "/api/ads";
  var all = [];
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function post(body) {
    return fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { error: "服务器没有响应" }; }).then(function (d) { if (!r.ok || d.error) throw new Error(d.error || "出错了"); return d; }); });
  }
  function cnDate(d) { var p = String(d || "").split("-"); return p.length === 3 ? (+p[0]) + "年" + (+p[1]) + "月" + (+p[2]) + "日" : d; }
  function msg(box, text, ok) { box.textContent = text; box.className = "fmsg " + (ok ? "ok" : "bad"); }

  function card(a) {
    var c = el("div", "ad"); c.id = "ad-" + a.id;
    var txt = a.desc || [a.title, a.city, a.price, a.name, a.phone, a.email, a.wechat].filter(Boolean).join("\n");
    String(txt).split(/\n+/).forEach(function (t) { if (t.trim()) c.appendChild(el("p", "", t)); });
    c.appendChild(el("div", "meta", cnDate(a.updated || a.date)));
    return c;
  }

  function render() {
    var box = $("adlist"); if (!box) return;
    box.innerHTML = "";
    if (!all.length) { box.appendChild(el("p", "empty", "目前还没有广告。")); return; }
    all.forEach(function (a) { box.appendChild(card(a)); });
    if (location.hash.indexOf("#ad-") === 0) { var t = document.getElementById(location.hash.slice(1)); if (t) { t.classList.add("hl"); t.scrollIntoView(); } }
  }

  function load() {
    return fetch(API, { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
      if (d.error) throw new Error(d.error);
      all = d.ads || [];
      render();
      var side = $("sideads");
      if (side) {
        side.innerHTML = "";
        if (!all.length) side.appendChild(el("p", "empty", "目前还没有广告。"));
        all.slice(0, 4).forEach(function (a) { var first = String(a.desc || a.title || "").split("\n")[0]; var l = el("a", "", first.length > 40 ? first.slice(0, 40) + "…" : first); l.href = "canting.html#ad-" + a.id; side.appendChild(l); });
      }
    }).catch(function (e) {
      var box = $("adlist"); if (box) { box.innerHTML = ""; box.appendChild(el("p", "empty", e.message && /准备/.test(e.message) ? e.message : "广告暂时读不出来，请稍后刷新。")); }
      var side = $("sideads"); if (side) side.innerHTML = "";
    });
  }

  function formData(f) {
    var o = {}; ["desc", "website"].forEach(function (k) { if (f.elements[k]) o[k] = f.elements[k].value; });
    return o;
  }

  function init() {
    if (!$("adlist")) { load(); return; }
    // 切换面板
    [].forEach.call(document.querySelectorAll("[data-show]"), function (b) {
      b.onclick = function () { var id = b.getAttribute("data-show"); ["postbox", "managebox"].forEach(function (x) { $(x).hidden = x !== id || !$(x).hidden; }); if (!$(id).hidden) $(id).scrollIntoView({ behavior: "smooth" }); };
    });
    // 登广告
    $("postform").onsubmit = function (e) {
      e.preventDefault(); var f = e.target, m = $("postmsg"), d = formData(f); d.action = "create";
      f.querySelector("button[type=submit]").disabled = true;
      post(d).then(function (r) {
        msg(m, "发布成功！广告编号 " + r.id + "，管理密码 " + r.password + "。请记下来，以后修改或删除要用。", true);
        f.reset(); load().then(function () { location.hash = "ad-" + r.id; render(); });
      }).catch(function (err) { msg(m, err.message, false); }).then(function () { f.querySelector("button[type=submit]").disabled = false; });
    };
    // 管理我的广告
    var mf = $("manageform"), mm = $("managemsg");
    function cred() { return { id: mf.elements.id.value.trim(), password: mf.elements.password.value }; }
    $("mget").onclick = function () {
      var c = cred(); c.action = "get";
      post(c).then(function (r) {
        var a = r.ad, ef = $("editform"); ef.hidden = false;
        ef.elements.desc.value = a.desc || "";
        msg(mm, "已读取广告 " + a.id + "，有效至 " + cnDate(a.expires) + "。改好后点「保存修改」。", true);
      }).catch(function (err) { msg(mm, err.message, false); });
    };
    $("mrenew").onclick = function () { var c = cred(); c.action = "renew"; post(c).then(function (r) { msg(mm, "已续期，新的有效期到 " + cnDate(r.expires) + "，广告也排到前面了。", true); load(); }).catch(function (err) { msg(mm, err.message, false); }); };
    $("mdel").onclick = function () { if (!confirm("确定删除这条广告？删除后不能恢复。")) return; var c = cred(); c.action = "delete"; post(c).then(function () { msg(mm, "广告已删除。", true); $("editform").hidden = true; load(); }).catch(function (err) { msg(mm, err.message, false); }); };
    $("editform").onsubmit = function (e) {
      e.preventDefault(); var d = formData(e.target), c = cred(); d.id = c.id; d.password = c.password; d.action = "update";
      post(d).then(function () { msg(mm, "修改已保存。", true); load(); }).catch(function (err) { msg(mm, err.message, false); });
    };
    // 管理员（canting.html#admin）
    if (location.hash === "#admin") {
      var ab = $("adminbox"); ab.hidden = false;
      $("aload").onclick = function () {
        post({ action: "admin_list", password: $("apw").value }).then(function (r) {
          var list = $("alist"); list.innerHTML = "";
          list.appendChild(el("p", "meta", "共 " + r.ads.length + " 条（含已过期未清理的）"));
          r.ads.forEach(function (a) {
            var row = el("div", "ad"); row.appendChild(card(a));
            if (a.expired) row.appendChild(el("p", "meta", "已过期"));
            var b = el("button", "btn2", "删除这条"); b.type = "button";
            b.onclick = function () { if (!confirm("删除广告 " + a.id + "？")) return; post({ action: "admin_delete", id: a.id, password: $("apw").value }).then(function () { row.remove(); load(); }).catch(function (err) { alert(err.message); }); };
            row.appendChild(b); list.appendChild(row);
          });
        }).catch(function (err) { alert(err.message); });
      };
    }
    load();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
