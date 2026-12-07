import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  MapPin, CalendarDays, Images, Heart, Plus, Compass, Clock3, Sparkles,
  Settings as SettingsIcon, Menu, X, ArrowUpRight, Trash2, Edit3, Search,
  ChevronRight, Camera, Map as MapIcon, LogOut, Shuffle, Bookmark, Send,
  LocateFixed, Check, LockKeyhole, Plane, Star, ExternalLink
} from "lucide-react";
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from "react-leaflet";
import L from "leaflet";
import type { Memory, Category, FuturePlace, Settings } from "./types";
import { hasSupabase, supabase } from "./lib/supabase";
import { loadMemories, saveMemories, loadFuture, saveFuture, loadSettings, saveSettings } from "./lib/storage";

type Page = "map" | "timeline" | "gallery" | "favorites" | "places" | "settings";
const categories: Category[] = ["First Date", "Romantic Moments", "Walks", "Restaurants", "Cinema", "Special Days", "Other"];
const categoryIcons: Record<Category, string> = {
  "First Date": "✦", "Romantic Moments": "♡", "Walks": "↗", "Restaurants": "⌂",
  "Cinema": "▣", "Special Days": "✧", "Other": "○"
};

const pinIcon = L.divIcon({
  className: "memory-pin-wrap",
  html: '<div class="memory-pin"><span>♥</span></div>',
  iconSize: [34, 42],
  iconAnchor: [17, 38]
});

function dateLabel(date: string) {
  if (!date) return "Date not set";
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}
function daysBetween(start: string) {
  if (!start) return 0;
  const d = new Date(`${start}T00:00:00`);
  if (Number.isNaN(d.getTime())) return 0;
  return Math.max(0, Math.floor((Date.now() - d.getTime()) / 86400000));
}
function MapClick({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click(e) { onPick(e.latlng.lat, e.latlng.lng); } });
  return null;
}
function Modal({ children, onClose, wide = false }: { children: React.ReactNode; onClose: () => void; wide?: boolean }) {
  return <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <motion.div className={`modal ${wide ? "modal-wide" : ""}`} initial={{ y: 18, opacity: 0, scale: .98 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 10, opacity: 0 }} transition={{ duration: .2 }}>
      <button className="icon-btn modal-close" onClick={onClose} aria-label="Close"><X size={18}/></button>{children}
    </motion.div>
  </motion.div>;
}
function App() {
  const [entered, setEntered] = useState(() => sessionStorage.getItem("our-memories:entered") === "yes");
  const [page, setPage] = useState<Page>("map");
  const [memories, setMemories] = useState<Memory[]>(loadMemories);
  const [future, setFuture] = useState<FuturePlace[]>(loadFuture);
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [selected, setSelected] = useState<Memory | null>(null);
  const [editing, setEditing] = useState<Memory | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showFutureForm, setShowFutureForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Memory | null>(null);
  const [imageViewer, setImageViewer] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [query, setQuery] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [authUser, setAuthUser] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => { saveMemories(memories); }, [memories]);
  useEffect(() => { saveFuture(future); }, [future]);
  useEffect(() => { saveSettings(settings); }, [settings]);
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setAuthUser(data.session?.user.email ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setAuthUser(session?.user.email ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const photoCount = memories.reduce((n, m) => n + m.photos.length, 0);
  const favorites = memories.filter(m => m.is_favorite);
  const days = daysBetween(settings.relationship_start_date);
  const firstDate = memories.length ? [...memories].sort((a,b) => a.date.localeCompare(b.date))[0].date : "";
  const filtered = useMemo(() => memories.filter(m => `${m.title} ${m.city} ${m.address} ${m.description}`.toLowerCase().includes(query.toLowerCase())), [memories, query]);

  const enter = () => { sessionStorage.setItem("our-memories:entered", "yes"); setEntered(true); };
  const notify = (s: string) => setToast(s);
  const openMemory = (m: Memory) => { setSelected(m); setPage("map"); };
  const toggleFavorite = (id: string) => setMemories(prev => prev.map(m => m.id === id ? { ...m, is_favorite: !m.is_favorite } : m));
  const randomMemory = () => {
    if (!memories.length) { notify("Add a memory first."); return; }
    const m = memories[Math.floor(Math.random() * memories.length)];
    setSelected(m); setPage("map"); notify("A little moment from your collection.");
  };
  const removeMemory = () => {
    if (!deleteTarget) return;
    setMemories(prev => prev.filter(m => m.id !== deleteTarget.id));
    if (selected?.id === deleteTarget.id) setSelected(null);
    setDeleteTarget(null); notify("Memory deleted.");
  };
  const submitAuth = async (e: React.FormEvent) => {
    e.preventDefault(); setAuthError("");
    if (!supabase) { setAuthError("Add your Supabase keys to .env to enable private accounts. You can use the local demo meanwhile."); return; }
    setAuthLoading(true);
    const result = authMode === "signup"
      ? await supabase.auth.signUp({ email: authEmail, password: authPassword })
      : await supabase.auth.signInWithPassword({ email: authEmail, password: authPassword });
    setAuthLoading(false);
    if (result.error) setAuthError(result.error.message);
    else { setAuthUser(authEmail); notify(authMode === "signup" ? "Check your email to confirm your account." : "Signed in."); }
  };
  const signOut = async () => { await supabase?.auth.signOut(); setAuthUser(null); };

  if (!entered) return <div className="intro-screen">
    <div className="intro-grain"/><div className="intro-orbit orbit-one"/><div className="intro-orbit orbit-two"/>
    <div className="intro-content">
      <div className="intro-mark"><span>O</span><i>♥</i><span>M</span></div>
      <p className="eyebrow">A PRIVATE COLLECTION</p>
      <h1>OUR<br/><em>MEMORIES</em></h1>
      <p className="intro-copy">Some moments deserve<br/>their own place in the world.</p>
      <button className="primary-btn intro-btn" onClick={enter}>Begin Our Journey <ArrowUpRight size={17}/></button>
      <p className="intro-foot">A little place for everything that matters</p>
    </div>
    <div className="intro-side-note">VOL. 01 — OUR STORY</div>
  </div>;

  const navItems: { id: Page; label: string; icon: React.ReactNode }[] = [
    { id: "map", label: "Our map", icon: <MapIcon size={18}/> },
    { id: "timeline", label: "Timeline", icon: <Clock3 size={18}/> },
    { id: "gallery", label: "Gallery", icon: <Images size={18}/> },
    { id: "favorites", label: "Favorites", icon: <Heart size={18}/> },
    { id: "places", label: "Future places", icon: <Plane size={18}/> }
  ];

  return <div className="app-shell">
    <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
      <div className="brand"><div className="brand-symbol">O<span>♥</span>M</div><div><strong>OUR MEMORIES</strong><small>OUR PRIVATE JOURNAL</small></div><button className="icon-btn mobile-close" onClick={() => setMobileMenu(false)}><X/></button></div>
      <div className="side-label">YOUR COLLECTION</div>
      <nav>{navItems.map(item => <button key={item.id} className={`nav-item ${page === item.id ? "active" : ""}`} onClick={() => { setPage(item.id); setMobileMenu(false); setSelected(null); }}>{item.icon}<span>{item.label}</span>{item.id === "favorites" && favorites.length > 0 && <small>{favorites.length}</small>}</button>)}</nav>
      <div className="sidebar-bottom">
        <div className="sidebar-note"><Sparkles size={16}/><p>Every place has a story.<br/><em>Every moment has a place.</em></p></div>
        <button className={`nav-item ${page === "settings" ? "active" : ""}`} onClick={() => setPage("settings")}><SettingsIcon size={18}/><span>Settings</span></button>
        <div className="profile-mini"><div className="avatar">O</div><div><strong>{settings.couple_name}</strong><small>{authUser ? authUser : "Private space"}</small></div><button className="icon-btn" title="Sign out" onClick={signOut}><LogOut size={16}/></button></div>
      </div>
    </aside>
    {mobileMenu && <div className="mobile-scrim" onClick={() => setMobileMenu(false)}/>}
    <main className="main-area">
      <header className="topbar">
        <button className="icon-btn mobile-menu-btn" onClick={() => setMobileMenu(true)}><Menu/></button>
        <div className="breadcrumb">OUR MEMORIES <span>/</span> <b>{navItems.find(n => n.id === page)?.label ?? "Settings"}</b></div>
        <div className="top-actions"><div className="privacy-pill"><LockKeyhole size={13}/> PRIVATE SPACE</div><button className="avatar avatar-small" onClick={() => setPage("settings")}>O</button></div>
      </header>

      <div className="content-area">
        {page === "map" && <section className="page-section">
          <div className="page-heading heading-row"><div><p className="eyebrow">A MAP OF US</p><h2>Every memory<br/><em>brings us closer.</em></h2><p className="subheading">A collection of places that became part of your story.</p></div><button className="primary-btn" onClick={() => { setEditing(null); setShowForm(true); }}><Plus size={17}/> Add a memory</button></div>
          <div className="stats-grid">
            <Stat icon={<Bookmark/>} value={memories.length} label="MEMORIES" />
            <Stat icon={<MapPin/>} value={new Set(memories.map(m => `${m.latitude.toFixed(3)},${m.longitude.toFixed(3)}`)).size} label="PLACES" />
            <Stat icon={<Camera/>} value={photoCount} label="PHOTOGRAPHS" />
            <Stat icon={<CalendarDays/>} value={days ? days.toLocaleString() : "—"} label="DAYS TOGETHER" />
          </div>
          {!hasSupabase && <div className="demo-banner"><Sparkles size={15}/><span>Local demo mode. Your changes are saved in this browser only. Configure Supabase for private accounts and shared cloud storage.</span><button onClick={() => setPage("settings")}>Set up <ChevronRight size={14}/></button></div>}
          <div className="map-toolbar"><div><h3>Our places</h3><p>{memories.length} moments pinned to the map</p></div><div className="toolbar-actions"><label className="search-box"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Find a memory"/></label><button className="soft-btn" onClick={randomMemory}><Shuffle size={15}/> Surprise me</button></div></div>
          <div className="map-layout">
            <div className="map-frame">
              <MapContainer center={[43.2389, 76.8897]} zoom={12} scrollWheelZoom className="leaflet-map">
                <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>
                {filtered.map(m => <Marker key={m.id} position={[m.latitude, m.longitude]} icon={pinIcon} eventHandlers={{ click: () => setSelected(m) }}><Popup><strong>{m.title}</strong><br/>{m.city} · {dateLabel(m.date)}</Popup></Marker>)}
                <MapClick onPick={() => {}}/>
              </MapContainer>
              <div className="map-caption"><span className="map-caption-dot"/> OPEN MAP <span>·</span> {memories.length} PINNED MOMENTS</div>
            </div>
            <div className="memory-list">
              <div className="list-header"><span>MEMORY INDEX</span><span>{filtered.length.toString().padStart(2,"0")}</span></div>
              {filtered.length === 0 ? <Empty icon={<MapPin/>} title="No memories found" text="Try another search or add your first memory."/> : filtered.slice().sort((a,b) => b.date.localeCompare(a.date)).map(m => <button key={m.id} className={`memory-row ${selected?.id === m.id ? "selected" : ""}`} onClick={() => setSelected(m)}>
                <div className="memory-thumb">{m.photos[0] ? <img src={m.photos[0].image_url} alt=""/> : <span>{categoryIcons[m.category]}</span>}</div>
                <div className="memory-row-copy"><strong>{m.title}</strong><small><MapPin size={11}/> {m.city || m.address || "Location not set"}</small><small>{dateLabel(m.date)}</small></div>
                <ChevronRight size={15}/>
              </button>)}
            </div>
          </div>
          <AnimatePresence>{selected && <MemoryDetail memory={selected} onClose={() => setSelected(null)} onFavorite={() => toggleFavorite(selected.id)} onEdit={() => { setEditing(selected); setShowForm(true); }} onDelete={() => setDeleteTarget(selected)} onImage={setImageViewer}/>}</AnimatePresence>
        </section>}

        {page === "timeline" && <section className="page-section narrow-page">
          <PageTitle eyebrow="THE STORY SO FAR" title={<>Our <em>timeline.</em></>} text="Little moments, in the order they happened." action={<button className="primary-btn" onClick={() => { setEditing(null); setShowForm(true); }}><Plus size={17}/> Add a memory</button>}/>
          {memories.length ? <div className="timeline">{memories.slice().sort((a,b) => a.date.localeCompare(b.date)).map((m,i) => <button key={m.id} className={`timeline-item ${i % 2 ? "right" : ""}`} onClick={() => openMemory(m)}>
            <div className="timeline-dot"/><div className="timeline-card">{m.photos[0] && <img src={m.photos[0].image_url} alt=""/>}<div className="timeline-card-body"><span className="eyebrow">{dateLabel(m.date)} · {m.city}</span><h3>{m.title}</h3><p>{m.description}</p><span className="text-link">View memory <ArrowUpRight size={14}/></span></div></div>
          </button>)}</div> : <Empty icon={<Clock3/>} title="Your story starts here" text="Add a memory to create your timeline."/>}
        </section>}

        {page === "gallery" && <section className="page-section">
          <PageTitle eyebrow="MOMENTS IN FRAME" title={<>The <em>gallery.</em></>} text="A visual collection of the days you want to keep close." action={<button className="primary-btn" onClick={() => { setEditing(null); setShowForm(true); }}><Plus size={17}/> Add a memory</button>}/>
          {photoCount ? <div className="gallery-grid">{memories.flatMap(m => m.photos.map(p => ({...p, memory:m}))).map(p => <button className="gallery-card" key={p.id} onClick={() => setImageViewer(p.image_url)}><img src={p.image_url} alt={p.memory.title}/><div className="gallery-overlay"><span>{p.memory.title}</span><small>{p.memory.city} · {dateLabel(p.memory.date)}</small></div></button>)}</div> : <Empty icon={<Images/>} title="No photographs yet" text="Add a memory and upload photographs to start your gallery."/>}
        </section>}

        {page === "favorites" && <section className="page-section">
          <PageTitle eyebrow="THE ONES TO KEEP CLOSE" title={<>Our <em>favorites.</em></>} text="The moments you marked as extra special."/>
          {favorites.length ? <div className="favorite-grid">{favorites.map(m => <MemoryCard key={m.id} memory={m} onOpen={() => openMemory(m)} onFavorite={() => toggleFavorite(m.id)}/>)}</div> : <Empty icon={<Heart/>} title="A space for favorites" text="Tap the heart on any memory to save it here."/>}
        </section>}

        {page === "places" && <section className="page-section">
          <PageTitle eyebrow="SOMEDAY, SOMEWHERE" title={<>Places to <em>discover.</em></>} text="A little list of places you hope to visit together." action={<button className="primary-btn" onClick={() => setShowFutureForm(true)}><Plus size={17}/> Add a place</button>}/>
          {future.length ? <div className="future-grid">{future.map(p => <div className="future-card" key={p.id}><div className="future-card-icon"><Plane/></div><span className="eyebrow">ON OUR WISH LIST</span><h3>{p.title}</h3><p><MapPin size={13}/> {p.city}</p><div className="future-card-bottom"><span>{p.description}</span><button className="icon-btn" onClick={() => { if(confirm("Remove this planned place?")) setFuture(prev => prev.filter(x => x.id !== p.id)); }}><Trash2 size={15}/></button></div></div>)}</div> : <Empty icon={<Plane/>} title="Dream up your next destination" text="Save a place you would love to visit."/>}
        </section>}

        {page === "settings" && <section className="page-section narrow-page">
          <PageTitle eyebrow="MAKE IT YOURS" title={<>A little more <em>personal.</em></>} text="Set the details that make this space feel like yours."/>
          <div className="settings-card"><div className="settings-card-head"><div className="settings-icon"><SettingsIcon/></div><div><h3>Your story</h3><p>These details appear around your collection.</p></div></div>
            <form className="form-grid" onSubmit={e => { e.preventDefault(); notify("Your settings have been saved."); }}>
              <Field label="Collection name"><input value={settings.couple_name} onChange={e => setSettings({...settings,couple_name:e.target.value})}/></Field>
              <div className="form-two"><Field label="Name one"><input value={settings.partner_one} onChange={e => setSettings({...settings,partner_one:e.target.value})}/></Field><Field label="Name two"><input value={settings.partner_two} onChange={e => setSettings({...settings,partner_two:e.target.value})}/></Field></div>
              <Field label="The date your story began"><input type="date" value={settings.relationship_start_date} onChange={e => setSettings({...settings,relationship_start_date:e.target.value})}/></Field>
              <Field label="A personal message"><textarea rows={3} value={settings.personal_message} onChange={e => setSettings({...settings,personal_message:e.target.value})}/></Field>
              <button className="primary-btn form-submit"><Check size={16}/> Save settings</button>
            </form>
          </div>
          <div className="settings-card"><div className="settings-card-head"><div className="settings-icon"><LockKeyhole/></div><div><h3>Private account</h3><p>{hasSupabase ? "Supabase authentication is configured." : "Connect Supabase to enable accounts and cloud sync."}</p></div></div>
            {authUser ? <div className="signed-in"><span><Check size={15}/> Signed in as {authUser}</span><button className="soft-btn" onClick={signOut}>Sign out</button></div> : <form className="form-grid" onSubmit={submitAuth}>
              <div className="form-two"><Field label="Email"><input type="email" required value={authEmail} onChange={e => setAuthEmail(e.target.value)} placeholder="you@example.com"/></Field><Field label="Password"><input type="password" required minLength={6} value={authPassword} onChange={e => setAuthPassword(e.target.value)} placeholder="At least 6 characters"/></Field></div>
              {authError && <p className="form-error">{authError}</p>}
              <div className="auth-actions"><button className="primary-btn" disabled={authLoading}>{authLoading ? "Please wait…" : authMode === "login" ? "Sign in" : "Create account"}</button><button type="button" className="text-button" onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}>{authMode === "login" ? "Create an account" : "I already have an account"}</button></div>
            </form>}
          </div>
          <div className="settings-card"><div className="settings-card-head"><div className="settings-icon"><DatabaseIcon/></div><div><h3>Data & privacy</h3><p>Local demo data is stored in this browser. Do not use local mode for sensitive private photos.</p></div></div><button className="soft-btn danger-soft" onClick={() => { if(confirm("Remove all local memories, future places and settings from this browser?")) { localStorage.removeItem("our-memories:v1:memories"); localStorage.removeItem("our-memories:v1:future"); localStorage.removeItem("our-memories:v1:settings"); setMemories([]); setFuture([]); setSettings({...settings, relationship_start_date:""}); notify("Local data cleared."); } }}>Clear local demo data</button></div>
          <p className="settings-footnote">For shared private use, configure Supabase, apply the included Row Level Security policies, and use private storage buckets. Never place a service-role key in this app.</p>
        </section>}
      </div>
      <footer className="app-footer"><span>OUR MEMORIES</span><span>MADE TO KEEP THE MOMENTS THAT MATTER</span><span>© {new Date().getFullYear()}</span></footer>
    </main>

    <AnimatePresence>{showForm && <MemoryForm memory={editing} onClose={() => { setShowForm(false); setEditing(null); }} onSave={m => { setMemories(prev => editing ? prev.map(x => x.id === m.id ? m : x) : [m, ...prev]); setShowForm(false); setEditing(null); setSelected(m); notify(editing ? "Memory updated." : "A new memory has been added."); }}/>}</AnimatePresence>
    <AnimatePresence>{showFutureForm && <FutureForm onClose={() => setShowFutureForm(false)} onSave={p => { setFuture(prev => [p,...prev]); setShowFutureForm(false); notify("Place added to your wish list."); }}/>}</AnimatePresence>
    <AnimatePresence>{deleteTarget && <Modal onClose={() => setDeleteTarget(null)}><div className="confirm-icon"><Trash2/></div><p className="eyebrow">ONE LAST CHECK</p><h2>Delete this memory?</h2><p className="modal-description">“{deleteTarget.title}” will be removed from this collection. This cannot be undone.</p><div className="modal-actions"><button className="soft-btn" onClick={() => setDeleteTarget(null)}>Keep memory</button><button className="primary-btn delete-btn" onClick={removeMemory}>Delete memory</button></div></Modal>}</AnimatePresence>
    <AnimatePresence>{imageViewer && <Modal onClose={() => setImageViewer(null)} wide><img className="lightbox-image" src={imageViewer} alt="Memory photograph"/></Modal>}</AnimatePresence>
    <AnimatePresence>{toast && <motion.div className="toast" initial={{ opacity:0,y:15 }} animate={{ opacity:1,y:0 }} exit={{ opacity:0,y:10 }}><Check size={16}/>{toast}</motion.div>}</AnimatePresence>
  </div>;
}

function DatabaseIcon() { return <LockKeyhole/>; }
function Stat({ icon, value, label }: { icon: React.ReactNode; value: string | number; label: string }) {
  return <div className="stat-card"><div className="stat-icon">{icon}</div><div><strong>{value}</strong><span>{label}</span></div></div>;
}
function PageTitle({ eyebrow, title, text, action }: { eyebrow: string; title: React.ReactNode; text: string; action?: React.ReactNode }) {
  return <div className="page-heading heading-row"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2><p className="subheading">{text}</p></div>{action}</div>;
}
function Empty({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return <div className="empty-state"><div className="empty-icon">{icon}</div><h3>{title}</h3><p>{text}</p></div>;
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}
function MemoryCard({ memory, onOpen, onFavorite }: { memory: Memory; onOpen: () => void; onFavorite: () => void }) {
  return <article className="favorite-card"><button className="favorite-image" onClick={onOpen}>{memory.photos[0] ? <img src={memory.photos[0].image_url} alt=""/> : <span>{categoryIcons[memory.category]}</span>}</button><div className="favorite-card-body"><div><span className="eyebrow">{dateLabel(memory.date)}</span><h3>{memory.title}</h3><p><MapPin size={12}/> {memory.city}</p></div><button className="icon-btn heart-active" onClick={onFavorite}><Heart size={17} fill="currentColor"/></button></div></article>;
}
function MemoryDetail({ memory, onClose, onFavorite, onEdit, onDelete, onImage }: { memory: Memory; onClose: () => void; onFavorite: () => void; onEdit: () => void; onDelete: () => void; onImage: (s: string) => void }) {
  return <motion.div className="detail-backdrop" initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} onClick={onClose}>
    <motion.aside className="detail-panel" initial={{ x:40,opacity:0 }} animate={{ x:0,opacity:1 }} exit={{ x:40,opacity:0 }} onClick={e => e.stopPropagation()}>
      <div className="detail-top"><span className="eyebrow">A MOMENT TO REMEMBER</span><button className="icon-btn" onClick={onClose}><X/></button></div>
      {memory.photos[0] && <button className="detail-cover" onClick={() => onImage(memory.photos[0].image_url)}><img src={memory.photos[0].image_url} alt=""/></button>}
      <div className="detail-content"><span className="category-tag">{categoryIcons[memory.category]} {memory.category}</span><h2>{memory.title}</h2><p className="detail-date"><CalendarDays size={15}/> {dateLabel(memory.date)}</p><p className="detail-location"><MapPin size={15}/> {memory.address || memory.city}</p><p className="detail-description">{memory.description}</p>
        {memory.personal_note && <blockquote>“{memory.personal_note}”</blockquote>}
        {memory.photos.length > 1 && <div className="detail-photos">{memory.photos.map(p => <button key={p.id} onClick={() => onImage(p.image_url)}><img src={p.image_url} alt=""/></button>)}</div>}
        <div className="detail-actions"><button className={`soft-btn ${memory.is_favorite ? "saved" : ""}`} onClick={onFavorite}><Heart size={15} fill={memory.is_favorite ? "currentColor" : "none"}/>{memory.is_favorite ? "Saved" : "Add to favorites"}</button><button className="soft-btn" onClick={onEdit}><Edit3 size={15}/> Edit</button><button className="icon-btn danger-icon" onClick={onDelete}><Trash2 size={16}/></button></div>
        <div className="coordinates"><span>COORDINATES</span><code>{memory.latitude.toFixed(5)}, {memory.longitude.toFixed(5)}</code></div>
      </div>
    </motion.aside>
  </motion.div>;
}
function MemoryForm({ memory, onClose, onSave }: { memory: Memory | null; onClose: () => void; onSave: (m: Memory) => void }) {
  const [form, setForm] = useState<Memory>(memory ?? { id: crypto.randomUUID(), title:"", description:"", date:new Date().toISOString().slice(0,10), city:"", address:"", latitude:43.2389, longitude:76.8897, category:"Other", personal_note:"", is_favorite:false, created_at:new Date().toISOString(), photos:[] });
  const [files, setFiles] = useState<string[]>(memory?.photos.map(p => p.image_url) ?? []);
  const [mapPick, setMapPick] = useState(false);
  const [error, setError] = useState("");
  const update = (key: keyof Memory, value: unknown) => setForm(prev => ({...prev,[key]:value}));
  const addFiles = (list: FileList | null) => {
    if (!list) return;
    Array.from(list).forEach(file => {
      if (!file.type.startsWith("image/")) { setError("Please choose image files only."); return; }
      if (file.size > 5 * 1024 * 1024) { setError("Each image must be smaller than 5 MB."); return; }
      const reader = new FileReader();
      reader.onload = () => setFiles(prev => [...prev, String(reader.result)]);
      reader.readAsDataURL(file);
    });
  };
  return <Modal onClose={onClose} wide><div className="form-modal-head"><p className="eyebrow">{memory ? "UPDATE YOUR STORY" : "ADD TO YOUR STORY"}</p><h2>{memory ? "Edit a memory." : "A new memory."}</h2><p>Save the details that make this moment yours.</p></div>
    <form className="memory-form" onSubmit={e => { e.preventDefault(); if (!form.title.trim() || !form.date || !form.city.trim()) { setError("Please add a title, date and city."); return; } onSave({...form, photos:files.map((image_url,i) => ({id:`${form.id}-${i}`,image_url}))}); }}>
      <div className="form-two"><Field label="Memory title *"><input required value={form.title} onChange={e => update("title",e.target.value)} placeholder="A day worth keeping"/></Field><Field label="Date *"><input required type="date" value={form.date} onChange={e => update("date",e.target.value)}/></Field></div>
      <div className="form-two"><Field label="City *"><input required value={form.city} onChange={e => update("city",e.target.value)} placeholder="Almaty"/></Field><Field label="Address or place"><input value={form.address} onChange={e => update("address",e.target.value)} placeholder="Park, café, street…"/></Field></div>
      <Field label="Category"><select value={form.category} onChange={e => update("category",e.target.value as Category)}>{categories.map(c => <option key={c}>{c}</option>)}</select></Field>
      <Field label="Description"><textarea rows={3} value={form.description} onChange={e => update("description",e.target.value)} placeholder="What made this moment special?"/></Field>
      <Field label="Personal note"><textarea rows={2} value={form.personal_note} onChange={e => update("personal_note",e.target.value)} placeholder="A thought you want to keep…"/></Field>
      <div className="form-two"><Field label="Latitude *"><input type="number" step="any" value={form.latitude} onChange={e => update("latitude",Number(e.target.value))}/></Field><Field label="Longitude *"><input type="number" step="any" value={form.longitude} onChange={e => update("longitude",Number(e.target.value))}/></Field></div>
      <div className="coordinate-help"><MapPin size={14}/> Choose the exact location by clicking on the map below, or enter coordinates manually.</div>
      <div className={`pick-map ${mapPick ? "pick-map-active" : ""}`}><MapContainer center={[form.latitude,form.longitude]} zoom={12} className="pick-map-inner"><TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap'/><Marker position={[form.latitude,form.longitude]} icon={pinIcon}/><MapClick onPick={(lat,lng) => { update("latitude",Number(lat.toFixed(6))); update("longitude",Number(lng.toFixed(6))); }}/></MapContainer><span className="pick-map-tip">Tap map to set pin</span></div>
      <div className="upload-box"><Camera size={18}/><div><strong>Photographs</strong><small>Up to 5 MB each · JPG, PNG, WEBP</small></div><label className="soft-btn upload-btn">Choose photos<input type="file" accept="image/*" multiple onChange={e => addFiles(e.target.files)}/></label></div>
      {files.length > 0 && <div className="preview-row">{files.map((src,i) => <div className="preview-image" key={i}><img src={src} alt="Preview"/><button type="button" onClick={() => setFiles(prev => prev.filter((_,j) => j !== i))}><X size={13}/></button></div>)}</div>}
      <label className="check-line"><input type="checkbox" checked={form.is_favorite} onChange={e => update("is_favorite",e.target.checked)}/> Save as a favorite</label>
      {error && <p className="form-error">{error}</p>}
      <div className="modal-actions"><button type="button" className="soft-btn" onClick={onClose}>Cancel</button><button className="primary-btn"><Check size={16}/> Save memory</button></div>
    </form>
  </Modal>;
}
function FutureForm({ onClose, onSave }: { onClose: () => void; onSave: (p: FuturePlace) => void }) {
  const [title,setTitle] = useState(""); const [city,setCity] = useState(""); const [description,setDescription] = useState("");
  return <Modal onClose={onClose}><p className="eyebrow">SOMEDAY, SOMEWHERE</p><h2>Add a future place.</h2><p className="modal-description">Keep a destination on your shared wish list.</p><form className="form-grid" onSubmit={e => { e.preventDefault(); if (!title.trim() || !city.trim()) return; onSave({id:crypto.randomUUID(),title,city,description,latitude:0,longitude:0,created_at:new Date().toISOString()}); }}><Field label="Place name"><input required value={title} onChange={e => setTitle(e.target.value)} placeholder="A place to discover"/></Field><Field label="City or country"><input required value={city} onChange={e => setCity(e.target.value)} placeholder="Kyoto, Japan"/></Field><Field label="Why this place?"><textarea rows={3} value={description} onChange={e => setDescription(e.target.value)} placeholder="What makes you want to go?"/></Field><div className="modal-actions"><button type="button" className="soft-btn" onClick={onClose}>Cancel</button><button className="primary-btn"><Plus size={16}/> Save place</button></div></form></Modal>;
}

export default App;
