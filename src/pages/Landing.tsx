import { ArrowDown, ArrowRight, CalendarDays, Check, Compass, GraduationCap, Network, ShieldCheck, Sparkles, Star, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/ui';
import './Landing.css';

const features = [
  { icon: Compass, title: 'Know where to focus', copy: 'Explore subjects and topics with a clear priority signal built from academic relevance—not guesswork.', tag: 'Topic prioritisation' },
  { icon: Star, title: 'Learn from real experience', copy: 'Compare community feedback and senior perspectives, with the reasons and advice behind each rating.', tag: 'Community insight' },
  { icon: Users, title: 'Get guidance from seniors', copy: 'Discover experienced students, ask questions and learn from people who have already navigated the course.', tag: 'Peer connection' },
  { icon: CalendarDays, title: 'Turn clarity into action', copy: 'Save topics, organise a study plan and keep your next steps visible as you make progress.', tag: 'Personal planning' },
];

const steps = [
  ['01', 'Explore', 'Find subjects, units and topics that matter to your course.'],
  ['02', 'Understand', 'See what drives priority and how much community feedback supports it.'],
  ['03', 'Plan', 'Save important topics and organise your preparation.'],
  ['04', 'Contribute', 'Share experience so the next student has better guidance.'],
];

export default function Landing() {
  return (
    <main className="landing-page" id="top">
      <header className="landing-nav">
        <Link to="/" className="landing-brand" aria-label="StudyPrior home"><Logo /></Link>
        <nav className="landing-nav-links" aria-label="Main navigation">
          <a href="#why-studyprior">Why StudyPrior</a>
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
        </nav>
        <div className="landing-nav-actions">
          <Link to="/login" className="landing-signin">Sign in</Link>
          <Link to="/register" className="landing-nav-cta">Get started <ArrowRight size={16} /></Link>
        </div>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-copy">
          <div className="landing-kicker"><span className="landing-kicker-dot" /> A clearer way to study</div>
          <h1>Know what actually matters.<br /><em>Skip the guesswork.</em></h1>
          <p className="landing-hero-lede">StudyPrior turns student experience into meaningful study priorities—so you can focus your effort, learn from seniors and plan with purpose.</p>
          <div className="landing-hero-actions">
            <Link to="/register" className="landing-primary">Create your account <ArrowRight size={17} /></Link>
            <a href="#how-it-works" className="landing-secondary">See how it works <ArrowDown size={16} /></a>
          </div>
          <div className="landing-proofline"><span><Check size={15} /> Explainable priorities</span><span><Check size={15} /> Student-led insight</span><span><Check size={15} /> Personal study planning</span></div>
        </div>

        <div className="landing-hero-visual" aria-label="Illustrative StudyPrior topic-priority preview">
          <div className="landing-orbit landing-orbit-one" />
          <div className="landing-orbit landing-orbit-two" />
          <div className="landing-preview-card">
            <div className="landing-preview-top"><div><span className="landing-preview-eyebrow">YOUR STUDY SNAPSHOT</span><strong>Topic priorities</strong></div><span className="landing-preview-mark"><GraduationCap size={19} /></span></div>
            <div className="landing-preview-subtitle">An example of how StudyPrior brings academic signals together.</div>
            <div className="landing-topic-row"><span className="landing-topic-num">01</span><div className="landing-topic-info"><strong>Boolean Algebra</strong><small>Digital Circuit Design</small></div><span className="landing-priority high">High priority</span></div>
            <div className="landing-topic-row"><span className="landing-topic-num">02</span><div className="landing-topic-info"><strong>Logic Gates</strong><small>Digital Circuit Design</small></div><span className="landing-priority must">Must study</span></div>
            <div className="landing-topic-row"><span className="landing-topic-num">03</span><div className="landing-topic-info"><strong>Number Systems</strong><small>Digital Circuit Design</small></div><span className="landing-priority medium">Medium</span></div>
            <div className="landing-preview-foot"><span><span className="landing-signal-dot" /> Built from student ratings</span><span>Illustrative preview</span></div>
          </div>
          <div className="landing-floating-note landing-note-top"><span className="landing-note-icon"><ShieldCheck size={17} /></span><span><strong>Clear signals</strong><small>Priority explained</small></span></div>
          <div className="landing-floating-note landing-note-bottom"><span className="landing-note-icon gold"><Users size={17} /></span><span><strong>Shared experience</strong><small>Learn together</small></span></div>
        </div>
      </section>

      <section className="landing-statement" id="why-studyprior">
        <div className="landing-section-label">THE PROBLEM WE'RE SOLVING</div>
        <div className="landing-statement-grid"><h2>A syllabus tells you <em>what</em> to study.<br />It rarely tells you <em>where to begin.</em></h2><p>Students often rely on scattered advice, assumptions and last-minute guesswork to decide what deserves attention. StudyPrior brings those signals into one structured place—so the next step feels clearer.</p></div>
      </section>

      <section className="landing-features" id="features">
        <div className="landing-section-heading"><div><div className="landing-section-label">MADE FOR THE STUDENT JOURNEY</div><h2>Everything connected.<br /><em>One clearer direction.</em></h2></div><p>Not just a list of topics. A connected space to discover, understand, prepare and contribute.</p></div>
        <div className="landing-feature-grid">
          {features.map(({ icon: Icon, title, copy, tag }, index) => (
            <article className="landing-feature-card" key={tag}>
              <div className="landing-feature-top"><span className="landing-feature-icon"><Icon size={21} strokeWidth={1.8} /></span><span className="landing-feature-index">0{index + 1}</span></div>
              <div><span className="landing-feature-tag">{tag}</span><h3>{title}</h3><p>{copy}</p></div>
              <span className="landing-feature-rule" />
            </article>
          ))}
        </div>
      </section>

      <section className="landing-model">
        <div className="landing-model-copy"><div className="landing-section-label">TRANSPARENCY BUILT IN</div><h2>Priority should be<br /><em>understandable.</em></h2><p>StudyPrior keeps its academic signals distinct, so a topic's priority is not confused with how difficult it feels or how much evidence is available.</p>
          <div className="landing-model-points">
            <div><span className="landing-model-check"><Check size={15} /></span><span><strong>Academic relevance</strong><small>Importance, exam relevance and interview relevance shape priority.</small></span></div>
            <div><span className="landing-model-check"><Check size={15} /></span><span><strong>Difficulty stays separate</strong><small>A challenging topic is not automatically a high-priority topic.</small></span></div>
            <div><span className="landing-model-check"><Check size={15} /></span><span><strong>Confidence reflects evidence</strong><small>Rating volume helps show how strong the community signal is.</small></span></div>
          </div>
        </div>
        <div className="landing-model-visual"><div className="landing-model-card"><div className="landing-model-card-head"><span>HOW TO READ A TOPIC</span><Sparkles size={18} /></div><div className="landing-model-main"><span className="landing-model-label">PRIORITY</span><strong>Academic relevance</strong><div className="landing-model-bars"><i /><i /><i /></div><small>Importance · Exam · Interview</small></div><div className="landing-model-split"><div><span>DIFFICULTY</span><strong>Separate rating</strong><small>How challenging it feels</small></div><div><span>CONFIDENCE</span><strong>Rating evidence</strong><small>How much feedback exists</small></div></div></div><div className="landing-model-caption"><ShieldCheck size={16} /> A transparent model—not a black box.</div></div>
      </section>

      <section className="landing-how" id="how-it-works">
        <div className="landing-section-heading"><div><div className="landing-section-label">A SIMPLE FLOW</div><h2>From uncertainty<br /><em>to a next step.</em></h2></div><p>StudyPrior makes the journey feel natural: discover what matters, understand why, and use that insight to move forward.</p></div>
        <div className="landing-steps">{steps.map(([num, title, copy]) => <article className="landing-step" key={num}><span>{num}</span><div><h3>{title}</h3><p>{copy}</p></div><ArrowRight className="landing-step-arrow" size={19} /></article>)}</div>
      </section>

      <section className="landing-final-cta">
        <div className="landing-final-decoration"><Network size={90} strokeWidth={0.7} /></div>
        <div className="landing-section-label">YOUR NEXT STEP STARTS HERE</div>
        <h2>Make every study decision<br /><em>a little more intentional.</em></h2>
        <p>Join a student community built around clearer priorities and shared experience.</p>
        <Link to="/register" className="landing-primary landing-final-button">Get started with StudyPrior <ArrowRight size={17} /></Link>
        <span className="landing-final-login">Already have an account? <Link to="/login">Sign in</Link></span>
      </section>

      <footer className="landing-footer"><Link to="/" className="landing-brand"><Logo /></Link><span>Study with clarity. Prioritise with purpose.</span><a href="#top">Back to top ↑</a></footer>
    </main>
  );
}