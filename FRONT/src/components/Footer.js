import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';

const Footer = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLandingSectionClick = (e, sectionId) => {
    e.preventDefault();
    if (location.pathname === '/') {
      const element = document.getElementById(sectionId);
      if (element) {
        const navOffset = 80;
        const elementPosition = element.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - navOffset;
        window.scrollTo({
          top: Math.max(0, offsetPosition),
          behavior: 'smooth'
        });
        window.history.pushState(null, '', `/#${sectionId}`);
      }
    } else {
      navigate(`/#${sectionId}`);
    }
  };

  return (
    <footer className="bg-gray-900 text-white py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center space-x-2 text-2xl font-black text-white hover:text-indigo-300 transition-colors inline-block mb-4">
              <span>Vanijya<span className="text-indigo-400">Setu</span></span>
            </Link>
            <p className="text-gray-400 text-sm leading-relaxed">
              Intelligent commerce, Indian GST invoicing, warehouse replenishment, and retail POS platform.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4 tracking-wide uppercase text-xs">Product</h4>
            <ul className="space-y-2 text-gray-400 text-sm">
              <li>
                <a
                  href="/#features"
                  onClick={(e) => handleLandingSectionClick(e, 'features')}
                  className="hover:text-white transition-colors cursor-pointer inline-flex items-center space-x-1"
                >
                  <span>Features</span>
                </a>
              </li>
              <li>
                <a
                  href="/#pricing"
                  onClick={(e) => handleLandingSectionClick(e, 'pricing')}
                  className="hover:text-white transition-colors cursor-pointer inline-flex items-center space-x-1"
                >
                  <span>Pricing</span>
                </a>
              </li>
              <li>
                <a
                  href="/#demo"
                  onClick={(e) => handleLandingSectionClick(e, 'demo')}
                  className="hover:text-white transition-colors cursor-pointer inline-flex items-center space-x-1"
                >
                  <span>Demo</span>
                </a>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Login
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4 tracking-wide uppercase text-xs">Company</h4>
            <ul className="space-y-2 text-gray-400 text-sm">
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link to="/support" className="hover:text-white transition-colors">
                  Support
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4 tracking-wide uppercase text-xs">Legal</h4>
            <ul className="space-y-2 text-gray-400 text-sm">
              <li>
                <Link to="/privacy-policy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms-of-service" className="hover:text-white transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400 text-xs">
          <p>&copy; 2026 VanijyaSetu. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
