import { Link } from 'react-router-dom';
import Logo from './Logo';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Link to="/" className="brand-link" aria-label="FoodFlow home">
            <Logo light />
          </Link>
          <p>
            Fresh, delicious food from the best local kitchens — tracked from the first sizzle to your
            doorstep.
          </p>
          <div className="footer-badges">
            <span className="footer-pill">🔒 Secure checkout</span>
            <span className="footer-pill">🛵 Live order tracking</span>
          </div>
        </div>

        <div className="footer-col">
          <h4>Explore</h4>
          <Link to="/">Home</Link>
          <Link to="/restaurants">All restaurants</Link>
          <Link to="/cart">Your cart</Link>
          <Link to="/my-orders">My orders</Link>
        </div>

        <div className="footer-col">
          <h4>Partner with us</h4>
          <Link to="/register?role=RESTAURANT_OWNER">Register your restaurant</Link>
          <Link to="/register?role=DELIVERY_PARTNER">Deliver with FoodFlow</Link>
          <Link to="/login">Partner login</Link>
        </div>

        <div className="footer-col">
          <h4>Contact</h4>
          <p>support@foodflow.com</p>
          <p>+91 90000 00001</p>
          <p>Mon – Sun · 9:00 am to 11:30 pm</p>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} FoodFlow. All rights reserved.</span>
        <span>Made with 🧡 for hungry people.</span>
      </div>
    </footer>
  );
}
