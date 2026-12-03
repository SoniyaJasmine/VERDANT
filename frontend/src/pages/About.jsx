import { useEffect } from "react";
import { Link } from "react-router-dom";

const plantImages = {
  hero: "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=1400&q=85",
  detail: "https://images.unsplash.com/photo-1497250681960-ef046c08a56e?auto=format&fit=crop&w=900&q=85",
  leaves: "https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=900&q=85",
};

export default function AboutPage({ title, content }) {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("about-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    document.querySelectorAll(".about-reveal").forEach((element) => {
      observer.observe(element);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <main className="verdant-about">
      <section className="about-hero">
        <div className="about-hero-copy">
          <span className="eyebrow about-eyebrow">THE WORLD OF VERDANT</span>
          <h1>
            A little more green.
            <br />
            <em>A lot more life.</em>
          </h1>
          <p>
            Bringing the calm, beauty and wonder of nature into the spaces
            where life happens.
          </p>
          <Link to="/shop" className="about-cta">
            EXPLORE OUR PLANTS <span>↗</span>
          </Link>
        </div>

        <div className="about-hero-visual">
          <div className="about-hero-image">
            <img src={plantImages.hero} alt="Lush green indoor plant" />
          </div>
          <span className="about-image-note">GROW AT YOUR OWN PACE</span>
          <span className="about-orbit about-orbit-one"></span>
          <span className="about-orbit about-orbit-two"></span>
        </div>

        <span className="about-hero-number">01 / OUR STORY</span>
      </section>

      <section className="about-story about-reveal">
        <div className="about-story-image">
          <img src={plantImages.detail} alt="Sunlight falling on green leaves" />
          <div className="about-image-caption">
            <span>ROOTED IN NATURE</span>
            <span>✳</span>
          </div>
        </div>

        <div className="about-story-copy">
          <span className="eyebrow">A NOTE FROM VERDANT</span>
          <h2>{title || "Our story"}</h2>
          <div className="about-admin-content">
            {content || "Our story is still growing. Please visit us again soon."}
          </div>
          <div className="about-signature">Grow beautifully.</div>
        </div>
      </section>

      <section className="about-values">
        <div className="about-values-heading about-reveal">
          <span className="eyebrow">THE VERDANT FEELING</span>
          <h2>More than plants.<br /><em>A way of living.</em></h2>
          <p>
            A greener space can make an everyday moment feel a little more
            special.
          </p>
        </div>

        <div className="about-values-grid">
          <article className="about-value-card about-reveal">
            <span className="about-value-index">01</span>
            <span className="about-value-icon">✳</span>
            <h3>Bring nature closer</h3>
            <p>Make room for natural beauty in the spaces you call home.</p>
          </article>

          <article className="about-value-card about-reveal">
            <span className="about-value-index">02</span>
            <span className="about-value-icon">❋</span>
            <h3>Find your own rhythm</h3>
            <p>Let caring for a plant become a small, meaningful daily ritual.</p>
          </article>

          <article className="about-value-card about-reveal">
            <span className="about-value-index">03</span>
            <span className="about-value-icon">✺</span>
            <h3>Grow with intention</h3>
            <p>Choose greenery that makes your space feel more like you.</p>
          </article>
        </div>
      </section>

      <section className="about-photo-section about-reveal">
        <img src={plantImages.leaves} alt="Beautiful tropical green foliage" />
        <div className="about-photo-overlay">
          <span className="eyebrow">MAKE SPACE FOR GREEN</span>
          <h2>Let your space<br /><em>come alive.</em></h2>
          <Link to="/shop" className="about-cta about-cta-light">
            FIND YOUR PLANT <span>↗</span>
          </Link>
        </div>
      </section>
    </main>
  );
}