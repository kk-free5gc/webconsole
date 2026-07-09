// WNC: one-time migration of DNN map keys to the reversible escape scheme.
//
// Background: the webconsole/UDR previously used a lossy escape (EscapeDnn = "."->"_",
// UnescapeDnn = "_"->"."). This is replaced by a reversible percent-style scheme
// ("_"->"_5F", "."->"_2E"; decode via /_XX/ hex). This script re-encodes existing
// stored keys so UDR (with the new decoder) serves the correct DNNs.
//
// Two collections carry DNN map keys:
//   * subscriptionData.provisionedData.smData  -> dnnConfigurations (was stored RAW by the
//       buggy webconsole, i.e. the key is the real DNN)
//   * policyData.ues.smData                    -> smPolicySnssaiData.<snssai>.smPolicyDnnData
//       (was stored with the OLD lossy escape, i.e. "."->"_")
//
// USAGE (run on the CN mongo host; BACK UP THE DB FIRST):
//   mongosh free5gc scripts/wnc-migrate-dnn-keys.js            # dry-run (prints planned changes)
//   mongosh free5gc --eval 'var APPLY=true' scripts/wnc-migrate-dnn-keys.js   # apply
//
// Idempotent-ish note: only run ONCE against pre-migration data. Keys that are already
// new-encoded (or plain, dot/underscore-free like "internet") are unchanged either way.

const APPLY_CHANGES = typeof APPLY !== "undefined" && APPLY === true;

// WNC: mirror of the Go EscapeDnn (must stay identical).
function newEncode(dnn) {
  let out = "";
  for (const ch of dnn) {
    if (ch === "_") out += "_5F";
    else if (ch === ".") out += "_2E";
    else out += ch;
  }
  return out;
}

// WNC: mirror of the OLD lossy UnescapeDnn ("_"->".") used to recover the real DNN
// from previously-escaped smPolicyDnnData keys.
function oldUnescape(key) {
  return key.split("_").join(".");
}

function remapKeys(obj, toRealDnn) {
  // returns { changed: bool, newObj } with keys transformed real->newEncode
  if (obj === undefined || obj === null) return { changed: false, newObj: obj };
  const out = {};
  let changed = false;
  for (const k of Object.keys(obj)) {
    const real = toRealDnn(k);
    const nk = newEncode(real);
    out[nk] = obj[k];
    if (nk !== k) changed = true;
  }
  return { changed, newObj: out };
}

let smTouched = 0;
let smChanged = 0;
db.getCollection("subscriptionData.provisionedData.smData")
  .find({})
  .forEach((doc) => {
    smTouched++;
    const { changed, newObj } = remapKeys(doc.dnnConfigurations, (k) => k /* raw real DNN */);
    if (changed) {
      smChanged++;
      print(
        `smData ueId=${doc.ueId} snssai=${JSON.stringify(doc.singleNssai)} keys: ` +
          `${Object.keys(doc.dnnConfigurations).join(",")} -> ${Object.keys(newObj).join(",")}`,
      );
      if (APPLY_CHANGES) {
        db.getCollection("subscriptionData.provisionedData.smData").updateOne(
          { _id: doc._id },
          { $set: { dnnConfigurations: newObj } },
        );
      }
    }
  });

let polTouched = 0;
let polChanged = 0;
db.getCollection("policyData.ues.smData")
  .find({})
  .forEach((doc) => {
    polTouched++;
    const snssaiData = doc.smPolicySnssaiData || {};
    let docChanged = false;
    for (const snssai of Object.keys(snssaiData)) {
      const entry = snssaiData[snssai];
      const { changed, newObj } = remapKeys(entry.smPolicyDnnData, oldUnescape);
      if (changed) {
        docChanged = true;
        print(
          `policy ueId=${doc.ueId} snssai=${snssai} smPolicyDnnData: ` +
            `${Object.keys(entry.smPolicyDnnData).join(",")} -> ${Object.keys(newObj).join(",")}`,
        );
        entry.smPolicyDnnData = newObj;
      }
    }
    if (docChanged) {
      polChanged++;
      if (APPLY_CHANGES) {
        db.getCollection("policyData.ues.smData").updateOne(
          { _id: doc._id },
          { $set: { smPolicySnssaiData: snssaiData } },
        );
      }
    }
  });

print("");
print(`smData:  scanned=${smTouched} changed=${smChanged}`);
print(`policy:  scanned=${polTouched} changed=${polChanged}`);
print(APPLY_CHANGES ? "APPLIED changes." : "DRY-RUN only (re-run with --eval 'var APPLY=true' to apply).");
