import Link from "next/link";
import { ProjectArchitecture } from "@/components/estate/project-architecture";
import { DATA } from "@/data/resume";
import { journalPosts } from "@/data/journal";
import {
  Engraving,
  Orrery,
  Seal,
  SectionHeading,
} from "@/components/estate/ornaments";
import { TechnologyStack } from "@/components/estate/laboratory";
import { MotionBoundary } from "@/components/estate/navigation";

const disciplines = [
  [
    "I",
    "Infrastructure & Cloud",
    "Built & operated",
    "Linux, Proxmox and cloud environments. Virtualization, Docker, Kubernetes, networking and high-availability architectures.",
    "Linux · Proxmox · Kubernetes · AWS",
  ],
  [
    "II",
    "DevOps & Automation",
    "Built & operated",
    "Reproducible infrastructure and software delivery through infrastructure as code, CI/CD, GitOps and observability.",
    "Terraform · Ansible · Prometheus · Grafana",
  ],
  [
    "III",
    "Artificial Intelligence",
    "In development",
    "Exploring self-hosted model serving, GPU-backed workloads and an inference gateway. Building the infrastructure that makes experimentation possible.",
    "Model inference · GPU computing · MLOps",
  ],
  [
    "IV",
    "Cybersecurity",
    "Engineering interest",
    "A focus on infrastructure security, secure system architecture and automation, informed by my studies in information security.",
    "Infrastructure security · Defensive engineering",
  ],
  [
    "V",
    "Distributed Systems",
    "Applied exploration",
    "Understanding resilience through replicated data services, distributed workloads, high availability and hybrid cloud failover.",
    "Fault tolerance · Networking · Observability",
  ],
  [
    "VI",
    "Blockchain & Web3",
    "Learning & exploration",
    "An expanding area of curiosity: smart contracts, decentralized applications and blockchain security fundamentals. A learning direction, with projects still to come.",
    "Smart contracts · Decentralized systems",
  ],
  [
    "VII",
    "Robotics & Embedded Systems",
    "Future exploration",
    "Exploring the meeting point of code and the physical world: robotic arms, electronics, embedded systems and mechanical engineering.",
    "Raspberry Pi · ESP32 · 3D printing",
  ],
];
const exhibits = [
  {
    problem:
      "Bring metrics, logs and time-series data into a coherent self-hosted environment.",
    objective: "Build an observable platform across virtual machines.",
    architecture: ["Proxmox VMs", "Data services", "Prometheus + Grafana"],
    decision:
      "Use purpose-built stores: PostgreSQL for relational data, ClickHouse for logs and TimescaleDB for time-series workloads.",
    challenge:
      "Coordinating telemetry across multiple services and virtual machines.",
    outcome:
      "A distributed platform with metrics, dashboards and SQL-driven analytics.",
    lesson:
      "A system is easier to understand when its telemetry is designed alongside its services.",
  },
  {
    problem:
      "Explore a Kubernetes environment that does not depend on a single control-plane node.",
    objective: "Build a resilient, self-hosted orchestration foundation.",
    architecture: ["Load balancer", "3 control planes", "6 worker nodes"],
    decision:
      "Use Talos Linux for the cluster, MetalLB for service exposure and Ingress-NGINX for routing.",
    challenge:
      "Bringing cluster lifecycle management and traffic routing into one environment.",
    outcome: "A nine-node cluster with Rancher for lifecycle management.",
    lesson:
      "Availability depends on both the control plane and the path traffic takes to workloads.",
  },
  {
    problem:
      "Explore workload continuity across a local cluster and a cloud environment.",
    objective: "Connect self-hosted Kubernetes with an AWS EKS standby layer.",
    architecture: ["Ingress routing", "Local Talos cluster", "AWS EKS standby"],
    decision:
      "Keep the self-hosted cluster primary and use ingress-based traffic switching between environments.",
    challenge: "Cross-cluster workload validation and synchronization.",
    outcome:
      "A hybrid architecture forming a foundation for automated failover.",
    lesson:
      "Workload continuity requires coordinating application state, deployment and routing.",
  },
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
            DG—001
            <br />
            COMPUTATIONAL STUDY
            <br />
            FORM / FIELD / FREQUENCY
          </div>
          <h1 className="hero-name" aria-label="Dhanraj Gangnaik">
            <span>DHANRAJ</span>
            <span>
              GANGNAIK<span className="name-period">.</span>
            </span>
          </h1>
          <div className="hero-instrument">
            <Orrery />
          </div>
          <span className="art-caption" aria-hidden="true">
            FIG. 001 / CONTINUOUS DISCONTINUITY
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
            <div className="hero-actions">
              <a className="button primary" href="#projects">
                Explore my work <span aria-hidden="true">↗</span>
              </a>
              <a className="text-link" href="#laboratory">
                Enter the laboratory ↗
              </a>
            </div>
          </div>
        </div>
        <div className="hero-bottom">
          <span>SYSTEMS THINKING / PRACTICAL CURIOSITY / OPEN EXPLORATION</span>
          <a href="#about">SCROLL TO EXPLORE ↓</a>
        </div>
      </section>
      <section className="biography section" id="about">
        <SectionHeading
          number="01"
          label="THE HUMAN BEHIND THE SYSTEMS"
          title="Inside the system."
        />
        <div className="bio-grid">
          <div className="bio-aside">
            <Seal />
            <p>
              On understanding
              <br />
              <em>how things work.</em>
            </p>
            <span className="eyebrow">
              DHANRAJ GANGNAIK
              <br />
              PUNE, MAHARASHTRA, INDIA
            </span>
          </div>
          <div className="bio-copy">
            <p className="dropcap">
              I am an engineer and technology enthusiast drawn to understanding
              how complex systems are designed, built, secured and operated.
            </p>
            <p>
              My journey began with Linux, infrastructure, cloud computing and
              automation. Working with self-hosted environments taught me to
              look beyond a running service—to the networks, dependencies and
              decisions that make it reliable.
            </p>
            <p>
              That curiosity now extends into cybersecurity, artificial
              intelligence and distributed systems. I enjoy building
              environments where ideas can be deployed, observed, tested and
              improved. To me, understanding a system means more than simply
              using it.
            </p>
            <p>
              Beyond that foundation, I’m beginning to explore blockchain,
              embedded systems and robotics. There is always another mechanism
              to understand.
            </p>
            <div className="education">
              <span className="eyebrow">EDUCATION · 2022–2026</span>
              <h3>{DATA.education[0].school}</h3>
              <p>{DATA.education[0].degree}</p>
            </div>
          </div>
        </div>
      </section>
      <section className="disciplines section" id="disciplines">
        <SectionHeading
          number="02"
          label="THE DISCIPLINES"
          title="Multiple disciplines. One curiosity."
        >
          A practical foundation in infrastructure. An open-ended curiosity for
          what comes next.
        </SectionHeading>
        <div className="discipline-grid">
          {disciplines.map(([roman, title, status, description, tools], i) => (
            <article className="discipline" key={title}>
              <div className="discipline-top">
                <span className="eyebrow">DOMAIN {roman}</span>
                <Engraving kind={i} />
              </div>
              <h3>{title}</h3>
              <span className="status">{status}</span>
              <p>{description}</p>
              <p className="specification">{tools}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="archives section" id="projects">
        <SectionHeading
          number="03"
          label="SELECTED WORK"
          title="Built. Tested. Documented."
        >
          Selected engineering work from my self-hosted infrastructure journey.
          Open each exhibit for the engineering record.
        </SectionHeading>
        <div className="exhibits">
          {DATA.projects.map((project, i) => (
            <article className="exhibit" key={project.title}>
              <div className="exhibit-art">
                <span className="eyebrow">
                  EXHIBIT 0{i + 1} · {project.dates}
                </span>
                <Engraving kind={i} />
                <span className="figure-caption">
                  SYSTEM STUDY /{" "}
                  {["OBSERVABILITY", "ORCHESTRATION", "RESILIENCE"][i]}
                </span>
              </div>
              <div className="exhibit-body">
                <span className="status">Documented implementation</span>
                <h3>{project.title}</h3>
                <p>{exhibits[i].problem}</p>
                <div className="tags">
                  {project.technologies.map((tech) => (
                    <span key={tech}>{tech}</span>
                  ))}
                </div>
                <div className="exhibit-links">
                  <a
                    className="text-link"
                    href={project.href}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Public repository ↗
                  </a>
                </div>
                <details>
                  <summary>
                    Read the engineering record{" "}
                    <span aria-hidden="true">+</span>
                  </summary>
                  <div className="case-study">
                    <h4>Engineering objective</h4>
                    <p>{exhibits[i].objective}</p>
                    <h4>Conceptual architecture</h4>
                    <ProjectArchitecture
                      nodes={exhibits[i].architecture}
                      notes={
                        [
                          [
                            "Virtual machines host the distributed services.",
                            "PostgreSQL, TimescaleDB and ClickHouse handle different data workloads.",
                            "Metrics and dashboards make service behaviour observable.",
                          ],
                          [
                            "MetalLB exposes services, with Ingress-NGINX handling traffic routing.",
                            "Three Talos control-plane nodes support control-plane resilience.",
                            "Six worker nodes run the distributed workloads.",
                          ],
                          [
                            "Ingress-based switching routes traffic between the environments.",
                            "The self-hosted Talos cluster is the primary workload environment.",
                            "The cloud cluster provides a standby failover layer.",
                          ],
                        ][i]
                      }
                    />
                    <h4>Key decision</h4>
                    <p>{exhibits[i].decision}</p>
                    <h4>Engineering consideration</h4>
                    <p>{exhibits[i].challenge}</p>
                    <h4>Implementation outcome</h4>
                    <p>{exhibits[i].outcome}</p>
                    <h4>Design takeaway</h4>
                    <p>{exhibits[i].lesson}</p>
                    <small>
                      Editorial summary of the existing portfolio record;
                      diagrams are conceptual, not deployment specifications.
                    </small>
                  </div>
                </details>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="laboratory-section" id="laboratory">
        <div className="section">
          <SectionHeading
            number="04"
            label="TECHNICAL ARSENAL"
            title="Engineering Ecosystem"
          >
            A living map of documented work, confirmed laboratory use and
            ongoing exploration.
          </SectionHeading>
          <TechnologyStack />
          <div className="lab-records">
            {DATA.currentlyWorkingOn.map((item, i) => (
              <article key={item.title}>
                <span className="eyebrow">
                  LAB RECORD 0{i + 1}{" "}
                  <span className="status">In development</span>
                </span>
                <h3>{item.title}</h3>
                <p>
                  {i === 0
                    ? "Building software delivery around Gitea, Woodpecker runners and a container registry. The focus is reliable pipelines and secure artifact distribution."
                    : "Exploring GPU passthrough on Proxmox, a LiteLLM model gateway and containerized inference workloads across virtual machines."}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="journal-section section" id="journal">
        <SectionHeading number="05" label="THE JOURNAL" title="Field notes.">
          Engineering notes, observations and discoveries—recorded as the work
          unfolds.
        </SectionHeading>
        {journalPosts.map((post) => (
          <Link
            className="journal-entry"
            href={`/blog/${post._meta.path}`}
            key={post._meta.path}
          >
            <span className="eyebrow">
              INFRASTRUCTURE
              <br />
              <time dateTime={post.publishedAt}>{post.publishedAt}</time>
            </span>
            <div>
              <h3>{post.title}</h3>
              <p>{post.summary}</p>
            </div>
            <span aria-hidden="true">↗</span>
          </Link>
        ))}
        <Link className="text-link" href="/blog">
          Open the journal →
        </Link>
      </section>
      <section className="curiosities section">
        <div>
          <span className="eyebrow">IN THE MARGINS · THE CURIOSITIES</span>
          <h2>
            There is always
            <br />
            <em>another question.</em>
          </h2>
          <p>
            Beyond the systems I build today, I’m curious about the meeting
            point of code and the physical world. These are interests and future
            explorations, rather than finished accomplishments.
          </p>
          <div className="tags">
            {[
              "Robotics & robotic arms",
              "Embedded systems",
              "Raspberry Pi & ESP32",
              "Electronics",
              "3D printing",
              "Mechanical engineering",
              "Blockchain research",
            ].map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        </div>
        <svg
          className="robot-arm"
          viewBox="0 0 360 300"
          fill="none"
          aria-hidden="true"
        >
          <path d="M55 265h245M91 250h170l15 15H76zM135 250l13-67h65l18 67M166 179L111 97l20-16 69 91M130 83l86-48 10 18-78 56M226 39l39 16-5 14-40-14M267 53l21-11 14 16-7 25-13-2 4-18-6-5-10 8" />
          <circle cx="180" cy="185" r="31" />
          <circle cx="180" cy="185" r="20" />
          <circle cx="125" cy="91" r="23" />
          <circle cx="125" cy="91" r="13" />
          <circle cx="221" cy="43" r="15" />
          <path
            d="M101 276h154M43 185h80M233 185h80M180 224v61M80 44h84M80 44v35M180 116v31"
            strokeDasharray="3 5"
          />
          <text x="180" y="295" textAnchor="middle">
            FIG. III — AN EXPLORATION YET TO COME
          </text>
        </svg>
      </section>
      <section className="correspondence section" id="contact">
        <span className="eyebrow">06 · CORRESPONDENCE</span>
        <h2>LET’S BUILD SOMETHING.</h2>
        <p>
          I welcome conversations about engineering, technology, research,
          collaboration and ambitious ideas.
        </p>
        <a className="email-link" href={`mailto:${DATA.contact.email}`}>
          {DATA.contact.email} <span aria-hidden="true">↗</span>
        </a>
        <div className="contact-socials">
          <a href={DATA.contact.social.GitHub.url}>GitHub ↗</a>
          <a href={DATA.contact.social.LinkedIn.url}>LinkedIn ↗</a>
        </div>
        <Seal />
      </section>
    </>
  );
}
