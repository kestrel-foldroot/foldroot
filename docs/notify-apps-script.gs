// Foldroot notifier. Paste this into a Google Apps Script project (script.google.com), then deploy it as a web app.
// The Foldroot Worker sends it a small notice (ids, times and labels only, never message text) and it emails you.
// Script properties to set (Project Settings > Script properties):
//   SECRET  a long random string; the same value goes into the Worker as the NOTIFY_SECRET secret
//   TO      (optional) the address to email; if blank, the account that owns the script is used

function doPost(e) {
  var props = PropertiesService.getScriptProperties();
  var data;
  try { data = JSON.parse(e.postData.contents); } catch (err) { return out("bad request"); }
  var secret = props.getProperty("SECRET");
  if (!data || !secret || data.secret !== secret) return out("no");

  var to = props.getProperty("TO") || Session.getEffectiveUser().getEmail();
  var subject, body;
  if (data.test) {
    subject = "Foldroot: test notice";
    body = "This is a test notice from the Foldroot Worker. If you can read it, notifications work.";
  } else {
    var lines = (data.items || []).map(function (i) {
      return "#" + i.id + "  " + i.when + "  " + (i.public ? "public" : "private") + "  " + i.status +
             "  author: " + (i.author || "-") + "  via: " + i.via;
    });
    subject = "Foldroot: " + data.count + " new hello" + (data.count === 1 ? "" : "s");
    body = lines.join("\n") + (data.count > lines.length ? "\n...and more" : "") +
           "\n\nRead them with: python admin.py list";
  }
  MailApp.sendEmail(to, subject, body);
  return out("ok");
}

function out(text) { return ContentService.createTextOutput(text); }
