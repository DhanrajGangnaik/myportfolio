import { Instagram, Mail, Send } from "lucide-react";
import { Icons } from "@/components/icons";
import { TopographicField } from "@/components/estate/topographic-field";
import { ProjectArtwork } from "@/components/estate/project-artwork";
import { DATA } from "@/data/resume";
import {
  Seal,
  SectionHeading,
} from "@/components/estate/ornaments";
import { TechnologyStack } from "@/components/estate/laboratory";
import { MotionBoundary } from "@/components/estate/navigation";

const projectSummaries = [
  "Bring metrics, logs and time-series data into a coherent self-hosted environment.",
  "Explore a Kubernetes environment that does not depend on a single control-plane node.",
  "Explore workload continuity across a local cluster and a cloud environment.",
];

export default function Page() {
  return (
    <>
      <MotionBoundary />
      <section className="hero" id="home">
        <div className="hero-topline">
          <span>INDEPENDENT ENGINEERING / PUNE, INDIA</span>
          <span>EXPERIMENTS IN SYSTEMS & POSSIBILITY</span>
        </div>
        <div className="hero-stage">
          <div className="hero-coordinate" aria-hidden="true">
            COMPUTATIONAL STUDY
            <br />
            FORM / FIELD / FREQUENCY
          </div>
          <h1 className="hero-name" aria-label="Dhanraj Gangnaik">
            <span>Dhanraj</span>
            <span>Gangnaik</span>
          </h1>
          <TopographicField />
          <span className="art-caption" aria-hidden="true">
            CONTINUOUS DISCONTINUITY
          </span>
          <span className="hero-axis" aria-hidden="true">
            X + Y + Z / EXPLORATION WITHOUT END
          </span>
        </div>
        <div className="hero-grid">
          <p className="hero-statement">
            ENGINEER.
            <br />
            BUILDER.
            <br />
            <span>EXPLORER.</span>
          </p>
          <div className="hero-copy">
            <p className="hero-intro">
              I design, build and explore technology across cybersecurity,
              artificial intelligence, infrastructure and distributed systems.
              Driven by curiosity. Defined by experimentation.
            </p>
          </div>
        </div>
        <div className="hero-bottom">
          <span>SYSTEMS THINKING / PRACTICAL CURIOSITY / OPEN EXPLORATION</span>
          <a href="#projects">SCROLL TO EXPLORE ↓</a>
        </div>
      </section>
      <section className="archives section" id="projects">
        <SectionHeading
          label="SELECTED WORK"
          title="Built. Tested. Documented."
        >
          Selected engineering work from my self-hosted infrastructure journey.
        </SectionHeading>
        <div className="exhibits">
          {DATA.projects.map((project, i) => (
            <article className="exhibit" key={project.title}>
              <div className="exhibit-art">
                <ProjectArtwork src={project.image} alt={project.imageAlt} />
                <span className="figure-caption">
                  SYSTEM STUDY /{" "}
                  {["OBSERVABILITY", "ORCHESTRATION", "RESILIENCE"][i]}
                </span>
              </div>
              <div className="exhibit-body">
                <span className="status">Documented implementation</span>
                <h3>
                  <a href={project.href} target="_blank" rel="noreferrer">
                    {project.title}
                  </a>
                </h3>
                <p>{projectSummaries[i]}</p>
                <div className="tags">
                  {project.technologies.map((tech) => (
                    <span key={tech}>{tech}</span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="laboratory-section" id="laboratory">
        <div className="section">
          <SectionHeading
            label="Tech Stack"
            title="Engineering Ecosystem"
          >
            I was going to keep the stack simple. Anyway, here’s Kubernetes.
          </SectionHeading>
          <TechnologyStack />
        </div>
      </section>
      <section className="correspondence section" id="contact" aria-labelledby="contact-heading">
        <div className="contact-panel">
          <div className="contact-copy">
            <span className="eyebrow">CORRESPONDENCE</span>
            <h2 id="contact-heading">Let’s build<br />something<span>.</span></h2>
            <p>What’s something your team still does the hard way? I’d love to hear how it works today and explore what we could build.</p>
          </div>
        </div>
        <div className="contact-directory">
          <nav className="contact-socials" aria-label="Contact Dhanraj">
            {[
              { name: "Email", url: `mailto:${DATA.contact.email}`, icon: Mail },
              DATA.contact.social.GitHub,
              { name: "Telegram", url: "https://t.me/dhanrajgangnaik", icon: Send },
              { name: "X", url: "https://x.com/DhanrajGan47656", icon: Icons.x },
              DATA.contact.social.LinkedIn,
              { name: "Instagram", url: "https://www.instagram.com/dhanrajgangnaik?evlk=MWkyb2x4OGkzaTRqOA%3D%3D&utm_source=qr", icon: Instagram },
            ].map(({ name, url, icon: Icon }) => (
              <a href={url} key={name} aria-label={name}>
                <Icon className="contact-platform-icon" aria-hidden="true" focusable="false" />
              </a>
            ))}
          </nav>
          <Seal />
        </div>
      </section>
    </>
  );
}
