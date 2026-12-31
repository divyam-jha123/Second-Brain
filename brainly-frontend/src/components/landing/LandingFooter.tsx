import { Link } from "react-router-dom";
import { SUPPORT_EMAIL } from "../../config";
import { GITHUB_URL, LOGO } from "./assets";

export const LandingFooter = () => (
  <footer className="lp-footer">
    <div className="lp-wrap">
      <p className="lp-wordmark lp-g" aria-hidden="true">
        Brain Expo
      </p>
      <div className="lp-footer-cols">
        <div className="lp-footer-about">
          <img src={LOGO} alt="Brain Expo" />
          <p>Your second brain for the web. Knowledge you actually use.</p>
        </div>
        <nav aria-label="Product">
          <b>Product</b>
          <a href="#library">Library</a>
          <a href="#how">How it works</a>
          <a href="#weekly">Weekly email</a>
          <a href="#pricing">Pricing</a>
        </nav>
        <nav aria-label="Get started">
          <b>Get started</b>
          <Link to="/sign-up">Create an account</Link>
          <Link to="/sign-in">Log in</Link>
          <a href={GITHUB_URL}>GitHub</a>
        </nav>
        <nav aria-label="Support">
          <b>Support</b>
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
          <Link to="/terms">Terms</Link>
          <Link to="/privacy">Privacy</Link>
        </nav>
      </div>
      <p className="lp-copyright">© 2026 Brain Expo. All rights reserved.</p>
    </div>
  </footer>
);
