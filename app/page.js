'use client';
import { useState, useEffect, useRef } from 'react';

const agentPrompts = {
  sales: {
    name: 'Alex',
    role: 'Sales Agent',
    greeting: "Hi! This is Alex from UYWNIX. I'm calling about AI voice agents that handle your business calls 24/7. Got a quick minute?",
    respond: (input) => {
      const l = input.toLowerCase();
      if (l.includes('price') || l.includes('cost') || l.includes('how much'))
        return "Our AI voice agents start at $500 setup + $99/month for 100 minutes and one phone number. Business plan is $299/month for 3 agents. Which works for you?";
      if (l.includes('what do you') || l.includes('what is'))
        return "We build AI voice agents that answer your calls 24/7, qualify leads, book appointments — never miss a customer again. What kind of business do you run?";
      if (l.includes('not interested') || l.includes('no thanks'))
        return "No worries! Can I at least send you an email with info? You might need it later.";
      if (l.includes('yes') || l.includes('sure') || l.includes('interested') || l.includes('demo'))
        return "Awesome! What's the best email to reach you? Our team will set up your demo within 48 hours.";
      if (l.includes('hello') || l.includes('hi') || l.includes('hey'))
        return "Hey! I'm Alex from UYWNIX. We help businesses automate phone calls with AI. Do you ever miss calls from customers?";
      return "Great point! Most businesses we work with were losing leads from missed calls. Our AI handles that 24/7. Want to know more or hear about pricing?";
    }
  },
  support: {
    name: 'Sam',
    role: 'Support Agent',
    greeting: "Hi there! I'm Sam, your AI support agent. How can I help you today?",
    respond: (input) => {
      const l = input.toLowerCase();
      if (l.includes('problem') || l.includes('issue') || l.includes('broken'))
        return "I'm sorry to hear that! Can you describe what's happening? I'll try to fix it right here.";
      if (l.includes('human') || l.includes('manager') || l.includes('speak to'))
        return "Of course! I'll have a team member reach out. What's your name and best callback number?";
      if (l.includes('thank'))
        return "You're welcome! Anything else I can help with?";
      return "I understand. Could you give me a bit more detail? I want to make sure we get this right for you.";
    }
  },
  booking: {
    name: 'Maya',
    role: 'Booking Agent',
    greeting: "Hello! I'm Maya, I can help you book an appointment. What day works for you?",
    respond: (input) => {
      const l = input.toLowerCase();
      if (l.includes('monday') || l.includes('tuesday') || l.includes('wednesday') || l.includes('thursday') || l.includes('friday') || l.includes('saturday'))
        return "Great choice! Morning, afternoon, or evening? And can I get your name for the booking?";
      if (l.includes('name') || l.includes('call me'))
        return "Got it! What's the best phone number or email to confirm your appointment?";
      if (l.includes('book') || l.includes('appointment'))
        return "I'd love to help! We have slots Monday-Saturday, 9AM to 6PM. What day works best?";
      return "What date and time work best? We're open Monday through Saturday, 9 AM to 6 PM.";
    }
  }
};

export default function Home() {
  const [agent, setAgent] = useState('sales');
  const [isActive, setIsActive] = useState(false);
  const [status, setStatus] = useState('Tap to start a conversation');
  const [statusClass, setStatusClass] = useState('');
  const [messages, setMessages] = useState([]);
  const [waveState, setWaveState] = useState('idle');
  const recognitionRef = useRef(null);
  const synthRef = useRef(typeof window !== 'undefined' ? window.speechSynthesis : null);
  const convRef = useRef(null);

  useEffect(() => {
    if (convRef.current) convRef.current.scrollTop = convRef.current.scrollHeight;
  }, [messages]);

  const selectAgent = (type) => {
    if (isActive) return;
    setAgent(type);
    setMessages([]);
    setStatus(`${agentPrompts[type].name} — ${agentPrompts[type].role}`);
  };

  const addMsg = (text, type) => {
    setMessages(prev => [...prev, { text, type, key: Date.now() + Math.random() }]);
  };

  const speak = (text) => {
    const synth = synthRef.current;
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1; u.pitch = 1;
    const voices = synth.getVoices();
    const v = voices.find(v => v.name.includes('Google') && v.lang.startsWith('en')) || voices.find(v => v.lang.startsWith('en'));
    if (v) u.voice = v;
    u.onstart = () => { setStatus('Speaking...'); setStatusClass('speaking'); setWaveState('speaking'); };
    u.onend = () => {
      if (isActive) { setStatus('Listening...'); setStatusClass('listening'); setWaveState('listening'); startListening(); }
    };
    synth.speak(u);
  };

  const startListening = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.continuous = true; rec.interimResults = true; rec.lang = 'en-US';
    rec.onresult = (e) => {
      let t = '';
      for (let i = e.resultIndex; i < e.results.length; i++) t += e.results[i][0].transcript;
      if (e.results[e.results.length - 1].isFinal) {
        const text = t.trim();
        if (text) handleInput(text);
      }
    };
    rec.onend = () => { if (isActive) rec.start(); };
    rec.start();
    recognitionRef.current = rec;
  };

  const handleInput = (text) => {
    addMsg(text, 'user');
    setStatus('Thinking...'); setStatusClass('thinking'); setWaveState('idle');
    if (recognitionRef.current) recognitionRef.current.stop();
    const response = agentPrompts[agent].respond(text);
    setTimeout(() => {
      addMsg(response, 'agent');
      speak(response);
    }, 500);
  };

  const toggleCall = () => {
    if (isActive) {
      setIsActive(false);
      synthRef.current?.cancel();
      if (recognitionRef.current) { recognitionRef.current.stop(); recognitionRef.current = null; }
      setStatus('Call ended'); setStatusClass(''); setWaveState('idle');
    } else {
      setIsActive(true);
      const g = agentPrompts[agent].greeting;
      addMsg(g, 'agent');
      setStatus('Speaking...'); setStatusClass('speaking'); setWaveState('speaking');
      speak(g);
    }
  };

  const bars = Array.from({ length: 20 }, (_, i) => i);

  return (
    <main>
      {/* Nav */}
      <nav className="topnav">
        <div className="topnav-inner">
          <div className="topnav-logo"><span>UYWNIX</span> Voice AI</div>
          <div className="topnav-links">
            <a href="https://uywnix.com">Home</a>
            <a href="#demo">Demo</a>
            <a href="#features">Features</a>
            <a href="https://wa.me/917011810776?text=Hi! I want the UYWNIX Voice AI agent" target="_blank"><button className="cta-btn">Get Started</button></a>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="hero-section">
        <div className="hero-orb1" /><div className="hero-orb2" />
        <div className="hero-content">
          <div className="hero-badge">🎙️ Live Voice AI Demo</div>
          <h1 className="hero-title">Talk to Your <span className="gradient-indigo">AI Agent</span> Right Now</h1>
          <p className="hero-desc">Experience the future of business communication. Our AI voice agent listens, understands, and responds — in real time. Try it free, no signup needed.</p>
          <a href="#demo"><button className="cta-btn" style={{ padding: '16px 40px', fontSize: 18 }}>Try Live Demo ↓</button></a>
        </div>
      </section>

      {/* Demo */}
      <section id="demo" className="demo-section">
        <div className="demo-inner">
          <div className="demo-card">
            <div className="demo-title">Live Voice Agent</div>
            <p className="demo-sub">Choose an agent & start talking</p>

            <div className="agent-pills">
              {Object.entries(agentPrompts).map(([key, a]) => (
                <div key={key} className={`agent-pill ${agent === key ? 'active' : ''}`} onClick={() => selectAgent(key)}>{a.role}</div>
              ))}
            </div>

            <div className="waveform">
              {bars.map(i => <div key={i} className={`wave-bar ${waveState}`} style={{ animationDelay: `${i * 0.05}s` }} />)}
            </div>

            <div className={`status ${statusClass}`}>{status}</div>

            <div className="conversation" ref={convRef}>
              {messages.map(m => (
                <div key={m.key} className={`msg msg-${m.type}`}>
                  {m.type === 'agent' ? <><div className="label">AI Agent</div>{m.text}</> : m.text}
                </div>
              ))}
            </div>

            <button className={`call-btn ${isActive ? 'active' : 'idle'}`} onClick={toggleCall}>
              {isActive ? '📴' : '🎤'}
            </button>
            <p className="btn-label">{isActive ? 'End Call' : 'Start Call'}</p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="features">
        <div className="features-inner">
          <div className="features-header">
            <div className="features-label">Why UYWNIX Voice AI</div>
            <h2 className="features-title">Built for <span className="gradient-indigo">Business</span></h2>
          </div>
          <div className="features-grid">
            <div className="feature-card"><span className="feature-icon">🕐</span><div className="feature-name">24/7 Availability</div><div className="feature-desc">Never miss a call. Your AI agent works round the clock, even when you're closed.</div></div>
            <div className="feature-card"><span className="feature-icon">🧠</span><div className="feature-name">Smart Conversations</div><div className="feature-desc">Understands context, handles objections, and qualifies leads like a trained rep.</div></div>
            <div className="feature-card"><span className="feature-icon">📅</span><div className="feature-name">Auto Booking</div><div className="feature-desc">Books appointments, confirms details, and sends reminders — all automatically.</div></div>
            <div className="feature-card"><span className="feature-icon">💰</span><div className="feature-name">Save 80% Costs</div><div className="feature-desc">One AI agent costs less than 1/10th of a human agent. No hiring, no training.</div></div>
            <div className="feature-card"><span className="feature-icon">📞</span><div className="feature-name">Phone + Web</div><div className="feature-desc">Works on phone lines AND your website. Meet customers wherever they are.</div></div>
            <div className="feature-card"><span className="feature-icon">⚡</span><div className="feature-name">Setup in 48 Hours</div><div className="feature-desc">From zero to live in 2 days. We handle everything — you just take the calls.</div></div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="cta-section">
        <div className="cta-box">
          <h2 className="cta-title">Ready to Never Miss a Lead?</h2>
          <p className="cta-desc">Get your AI voice agent set up in 48 hours. Starting at just $500 setup + $99/month.</p>
          <a href="https://wa.me/917011810776?text=Hi! I want the UYWNIX Voice AI agent for my business" target="_blank">
            <button className="cta-btn" style={{ padding: '16px 40px', fontSize: 18 }}>Get Your Agent Now →</button>
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="site-footer">
        <p>© {new Date().getFullYear()} UYWNIX · <a href="https://uywnix.com">uywnix.com</a></p>
      </footer>
    </main>
  );
}