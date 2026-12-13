import Navigation from "@/components/layout/Navigation";
import Footer from "@/components/layout/Footer";
import IntroHud from "@/components/intro/IntroHud";
import Choreographer from "@/components/intro/Choreographer";
import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Journey from "@/components/sections/Journey";
import Projects from "@/components/sections/Projects";
import Toolkit from "@/components/sections/Toolkit";
import Explorations from "@/components/sections/Explorations";
import Contact from "@/components/sections/Contact";

export default function Home() {
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <IntroHud />
      <Navigation />
      <main id="main">
        <Hero />
        <Projects />
        <Toolkit />
        <About />
        <Journey />
        <Explorations />
        <Contact />
      </main>
      <Footer />
      <Choreographer />
    </>
  );
}
