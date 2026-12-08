import React from 'react';
import '../styles/Navbar.css';

function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <span className="brand__mark brand__mark--sm">UE</span>
          <span>
            <strong>UniEvents</strong>: University Events &amp; Student Clubs Platform
          </span>
        </div>

        <div>© {new Date().getFullYear()} CS-309 System Project. All rights reserved.</div>
      </div>
    </footer>
  );
}

export default Footer;
