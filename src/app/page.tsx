"use client";

import Image from "next/image";
import { ArrowRight, Check, Code2, Database, Layers3, Menu, Smartphone, Sparkles, X } from "lucide-react";
import { useState } from "react";
import About from "../components/About";

const services = [
  {
    icon: Code2,
    title: "Web Applications",
    slug: "web-applications",
    text: "Powerful websites, platforms, portals and dashboards built around your business.",
  },
  {
    icon: Smartphone,
    title: "Mobile Applications",
    slug: "mobile-applications",
    text: "Modern mobile experiences designed for the people who use your product.",
  },
  {
    icon: Database,
    title: "Business Systems",
    slug: "business-systems",
    text: "POS, CRM, inventory, booking, ERP and custom management systems.",
  },
  {
    icon: Layers3,
    title: "Custom Software",
    slug: "custom-software",
    text: "If your business needs it, we can design and build it from the ground up.",
  },
];

const reasons = [
  "Deep understanding of your idea",
  "Fast execution without cutting corners",
  "Fair, competitive pricing",
  "Modern UI/UX that people enjoy using",
  "Real understanding of how businesses work",
  "Technology explained in plain language",
];

export default function Home() {
  const [open, setOpen] = useState(false);
  return (
    <main>
      <nav className="nav"><div className="nav-inner">
        <a className="wordmark" href="#top" aria-label="The Software Guys home">THE SOFTWARE<br/>GUYS</a>
        <div className={`nav-links ${open ? "open" : ""}`}>
          <a href="#about" onClick={() => setOpen(false)}>About</a><a href="#services" onClick={() => setOpen(false)}>Services</a><a href="#work" onClick={() => setOpen(false)}>Work</a><a href="#products" onClick={() => setOpen(false)}>Products</a><a href="#contact" onClick={() => setOpen(false)}>Contact</a>
        </div>
        <a className="nav-cta" href="#contact">Let's Build <ArrowRight size={17}/></a>
        <button className="menu" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X/> : <Menu/>}</button>
      </div></nav>

      <section className="hero" id="top"><div className="grid-bg"/><div className="hero-inner">
        <div className="hero-copy"><div className="eyebrow"><span/> SOFTWARE SOLUTIONS, WITHOUT THE COMPLEXITY</div>
          <h1>Your idea.<br/><span>Our software.</span></h1>
          <p className="hero-lead">We turn ideas into powerful digital systems that help businesses save time, grow faster, and work smarter.</p>
          <div className="actions"><a className="button primary" href="#contact">Build your idea <ArrowRight size={18}/></a><a className="button ghost" href="#work">See our work</a></div>
          <div className="hero-proof"><div><strong>FAST</strong><span>execution</span></div><div><strong>SMART</strong><span>solutions</span></div><div><strong>REAL</strong><span>business value</span></div></div>
        </div>
        <div className="hero-art"><div className="orb orb-a"/><div className="orb orb-b"/><div className="mascot-card"><Image src="/assets/mascot.png" alt="The Software Guys mascot" width={560} height={565} priority/><div className="mascot-tag"><Sparkles size={16}/> Ready to build.</div></div><div className="code-chip">&lt;idea /&gt; <ArrowRight size={14}/> reality</div></div>
      </div></section>

      <section className="statement" id="about"><div className="section-inner statement-inner"><p className="mini">THE SOFTWARE GUYS</p><h2>You don't need to speak tech.<br/><span>Just tell us the idea.</span></h2><p>We listen to the business behind the idea, challenge it when needed, simplify the technology, and build a solution that creates real value.</p></div></section>

      <section className="services" id="services"><div className="section-inner"><div className="section-head"><div><p className="mini">WHAT WE BUILD</p><h2>Whatever your business needs,<br/><span>we build it.</span></h2></div><p>From a focused digital product to a complete business ecosystem, our job is to turn your vision into something real.</p></div><div className="service-grid">{services.map(({ icon: Icon, title, text, slug }, i) => (
  <article className="service-card" key={title}>
    <div className="service-number">0{i + 1}</div>

    <div className="icon">
      <Icon size={23} />
    </div>

    <h3>{title}</h3>

    <p>{text}</p>

    <a href={`/services/${slug}`}>
      Explore <ArrowRight size={16} />
    </a>
  </article>
))}</div></div></section>

      <section className="why" id="work"><div className="section-inner why-grid"><div><p className="mini">WHY THE SOFTWARE GUYS?</p><h2>We don't just<br/><span>execute ideas.</span><br/>We enhance them.</h2><p className="body-copy">Our brand is built around deep idea understanding, speed, fair pricing, modern design and real business awareness.</p><a className="text-link" href="#contact">Start a conversation <ArrowRight size={18}/></a></div><div className="reasons">{reasons.map((r,i)=><div className="reason" key={r}><span>{String(i+1).padStart(2,"0")}</span><p>{r}</p><Check size={18}/></div>)}</div></div></section>

      <section className="process"><div className="section-inner"><div className="section-head process-head"><div><p className="mini">HOW WE WORK</p><h2>From <span>idea</span><br/>to reality.</h2></div><p>No technical jargon. No disappearing after delivery. Just a clear path from the first conversation to a working product.</p></div><div className="steps">{["Tell us your idea","Understand the business","Design the solution","Build & iterate","Launch","Keep improving"].map((s,i)=><div className="step" key={s}><span>0{i+1}</span><h3>{s}</h3>{i<5 && <ArrowRight className="step-arrow" size={20}/>}</div>)}</div></div></section>

      <section className="products" id="products"><div className="section-inner product-banner"><div><p className="mini">PRODUCT INNOVATION</p><h2>We don't only build<br/><span>for clients.</span></h2><p>We create our own software ideas and digital products too — built around real market problems and opportunities.</p><a className="button light" href="#contact">Explore our products <ArrowRight size={18}/></a></div><div className="product-visual"><div className="floating-pill">BUILD</div><Image src="/assets/tsg-seal.png" alt="The Software Guys seal" width={330} height={330}/><div className="floating-pill pill-bottom">INNOVATE</div></div></div></section>

      <section className="contact" id="contact"><div className="section-inner contact-box"><div><p className="mini">HAVE AN IDEA?</p><h2>Let's build<br/><span>something real.</span></h2></div><div><p>Tell us what you're trying to build. We'll help turn the idea into a clear, practical software solution.</p><a className="button primary" href="mailto:hello@thesoftwareguys.com">Talk to The Software Guys <ArrowRight size={18}/></a></div></div></section>

      <footer><div className="section-inner footer-inner"><div><a className="wordmark footer-mark" href="#top">THE SOFTWARE<br/>GUYS</a><p>We turn your idea into real software — faster and smarter.</p></div><div className="footer-links"><a href="#about">About</a><a href="#services">Services</a><a href="#work">Work</a><a href="#products">Products</a><a href="#contact">Contact</a></div><p className="copyright">© 2026 The Software Guys</p></div></footer>
    
    </main>
  );
}
