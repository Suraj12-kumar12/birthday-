import { useEffect, useState } from "react";
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { auth, db, storage, firebaseReady } from "./firebase";
import { initialContent } from "./content";

const clone = (v) => JSON.parse(JSON.stringify(v));
function App() {
  const [content, setContent] = useState(initialContent);
  const [screen, setScreen] = useState("welcome");
  const [adminOpen, setAdminOpen] = useState(location.hash === "#admin");
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!firebaseReady) return;
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (!u) { setIsAdmin(false); return; }
      const admin = await getDoc(doc(db, "admins", u.uid));
      setIsAdmin(admin.exists() && admin.data().active === true);
    });
  }, []);
  useEffect(() => {
    if (!firebaseReady) return;
    getDoc(doc(db, "site", "published")).then(s => {
      if (s.exists()) setContent({ ...initialContent, ...s.data().content });
    }).catch(() => {});
  }, []);
  useEffect(() => { setDraft(JSON.stringify(content, null, 2)); }, [content]);

  const start = () => {
    setScreen("entrance");
    if ("speechSynthesis" in window) {
      const msg = new SpeechSynthesisUtterance(content.entrance.speech);
      msg.lang = "hi-IN"; msg.rate = 1.04; msg.pitch = 1.2;
      window.speechSynthesis.cancel(); window.speechSynthesis.speak(msg);
    }
  };
  const publish = async () => {
    try {
      const parsed = JSON.parse(draft);
      await setDoc(doc(db, "site", "published"), { content: parsed, updatedAt: new Date().toISOString() });
      await setDoc(doc(db, "site", "draft"), { content: parsed, updatedAt: new Date().toISOString() });
      setContent(parsed); setNotice("Published! The birthday page is updated.");
    } catch (e) { setNotice("Could not publish: " + e.message); }
  };
  const login = async (e) => {
    e.preventDefault(); setBusy(true); setNotice("");
    try { await signInWithEmailAndPassword(auth, email, password); setNotice("Signed in. Checking admin access…"); }
    catch (err) { setNotice(err.message); }
    finally { setBusy(false); }
  };
  const upload = async (e) => {
    const file = e.target.files?.[0]; if (!file || !storage) return;
    setBusy(true);
    try {
      const path = "birthday-media/" + Date.now() + "-" + file.name;
      const target = ref(storage, path); await uploadBytes(target, file);
      const url = await getDownloadURL(target);
      setDraft(old => old.replace('"image": ""', '"image": "' + url + '"'));
      setNotice("Uploaded. The file URL is ready in the editor; save/publish to use it.");
    } catch (err) { setNotice(err.message); }
    finally { setBusy(false); }
  };

  if (adminOpen) return <main className="admin-page"><div className="admin-card">
    <a className="back" href="#" onClick={() => setAdminOpen(false)}>← Back to birthday page</a>
    <p className="eyebrow">PRIVATE CONTROL ROOM</p><h1>Birthday CMS 🎀</h1>
    {!firebaseReady ? <p className="warning">Firebase is not configured yet. Add the VITE_FIREBASE values in your hosting environment.</p> :
      !user ? <form onSubmit={login} className="login-form"><label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required /></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required /></label><button disabled={busy}>Sign in</button></form> :
      !isAdmin ? <><p>Your account is signed in but is not on the admin allowlist.</p><button onClick={()=>signOut(auth)}>Sign out</button></> :
      <><p>Edit every word, emoji, caption, roast, and section in the content JSON below. Use valid JSON.</p><textarea className="json-editor" value={draft} onChange={e=>setDraft(e.target.value)} spellCheck="false" /><label className="upload">Upload photo / GIF / audio / video<input type="file" accept="image/*,video/*,audio/*" onChange={upload} /></label><div className="actions"><button onClick={()=>setDraft(JSON.stringify(initialContent,null,2))}>Reset editor</button><button onClick={publish} disabled={busy}>Save & publish</button><button className="muted" onClick={()=>signOut(auth)}>Sign out</button></div></>}
    {notice && <p className="notice">{notice}</p>}
  </div></main>;

  return <main className="site-shell">
    <div className="sparkle s1">✦</div><div className="sparkle s2">♡</div><div className="sparkle s3">✧</div>
    <header><span>🎀 A DAY MADE FOR YOU 🎀</span><button className="admin-link" onClick={()=>{location.hash="admin";setAdminOpen(true)}}>Admin</button></header>
    {screen === "welcome" && <section className="hero"><div className="orb">🎁</div><p className="eyebrow">{content.welcome.eyebrow}</p><h1>{content.welcome.title}</h1><p className="script">It's all about {content.recipient}</p><button className="big-button" onClick={start}>{content.welcome.button}</button></section>}
    {screen === "entrance" && <section className="hero"><div className="character">🐻‍❄️💗</div><p className="eyebrow">ATTENTION EVERYONE!</p><h1>{content.entrance.title}</h1><p>{content.entrance.subtitle}</p><p className="speech">{content.entrance.speech}</p><button className="big-button" onClick={()=>setScreen("cake")}>LET'S CELEBRATE 🎂</button></section>}
    {screen === "cake" && <section className="hero"><div className="cake">🎂</div><h1>{content.cake.title}</h1><p>{content.cake.subtitle}</p><button className="big-button" onClick={()=>setScreen("letter")}>{content.cake.button}</button></section>}
    {screen === "letter" && <section className="panel"><p className="eyebrow">FROM THE HEART</p><h1>{content.letter.title}</h1><p className="letter">{content.letter.body}</p><button className="big-button" onClick={()=>setScreen("memories")}>NEXT 💌</button></section>}
    {screen === "memories" && <section className="panel"><h1>{content.memories.title}</h1><p>{content.memories.subtitle}</p><div className="memory-grid">{content.memories.items?.map((item,i)=><figure key={i}><img src={item.url} alt={item.caption || "Memory"} /><figcaption>{item.caption}</figcaption></figure>)}</div><button className="big-button" onClick={()=>setScreen("roast")}>NEXT 😂</button></section>}
    {screen === "roast" && <section className="panel"><h1>{content.roast.title}</h1><div className="roasts">{content.roast.lines?.map((line,i)=><p key={i}>{line}</p>)}</div><button className="big-button" onClick={()=>setScreen("anime")}>SURVIVED? NEXT 🔥</button></section>}
    {screen === "anime" && <section className="panel"><h1>{content.anime.title}</h1><p>{content.anime.subtitle}</p>{content.anime.image && <img className="anime-image" src={content.anime.image} alt="Anime birthday surprise" />}<div className="anime-emoji">🌸 ⚔️ ✨</div><button className="big-button" onClick={()=>setScreen("finale")}>FINAL SURPRISE 💖</button></section>}
    {screen === "finale" && <section className="hero"><div className="orb">💖</div><h1>{content.finale.title}</h1><p className="final-message">{content.finale.body}</p><button className="big-button" onClick={()=>{setScreen("welcome");window.speechSynthesis?.cancel()}}>{content.finale.button}</button></section>}
    <footer>MADE WITH EXTRA LOVE FOR {content.recipient.toUpperCase()} ✨</footer>
  </main>;
}
export default App;