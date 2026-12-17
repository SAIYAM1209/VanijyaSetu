import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer';

const SupportPage = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);


  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [activeFaq, setActiveFaq] = useState(null);

  const categories = [
    { id: 'all', name: 'All Topics', icon: 'fas fa-list' },
    { id: 'getting-started', name: 'Getting Started', icon: 'fas fa-rocket' },
    { id: 'invoicing', name: 'Invoicing', icon: 'fas fa-receipt' },
    { id: 'inventory', name: 'Inventory', icon: 'fas fa-boxes' },
    { id: 'customers', name: 'Customers', icon: 'fas fa-users' },
    { id: 'attendance', name: 'Attendance', icon: 'fas fa-clock' },
    { id: 'billing', name: 'Billing & Payments', icon: 'fas fa-credit-card' },
    { id: 'technical', name: 'Technical Support', icon: 'fas fa-cogs' }
  ];

  const faqs = [
    {
      id: 1,
      category: 'getting-started',
      question: 'How do I get started with VanijyaSetu?',
      answer: 'Getting started is easy! Simply sign up for a free trial, complete your business profile setup, and you can start creating invoices and managing your business immediately. Our onboarding wizard will guide you through each step.'
    },
    {
      id: 2,
      category: 'invoicing',
      question: 'Can I create GST-compliant invoices?',
      answer: 'Yes! All our invoices are fully GST-compliant. The system automatically calculates CGST, SGST, and IGST based on your business location and customer details. You can also add HSN codes and generate GST reports for filing.'
    },
    {
      id: 3,
      category: 'inventory',
      question: 'How does inventory tracking work?',
      answer: 'Our inventory system tracks stock levels in real-time. When you create an invoice, stock is automatically deducted. You can set reorder levels to get alerts when stock is low, and generate purchase orders to restock.'
    },
    {
      id: 4,
      category: 'customers',
      question: 'Can I import my existing customer data?',
      answer: 'Absolutely! You can import customer data using CSV files. Our system supports bulk imports and will map your existing data fields to our format. We also provide templates to ensure smooth data migration.'
    },
    {
      id: 5,
      category: 'attendance',
      question: 'How does the QR code attendance system work?',
      answer: 'Employees can mark attendance by scanning a QR code with their mobile device. The system records clock-in and clock-out times, calculates working hours, and automatically flags late arrivals. Geofencing ensures location accuracy.'
    },
    {
      id: 6,
      category: 'billing',
      question: 'What payment methods do you accept?',
      answer: 'We accept all major payment methods including credit/debit cards, UPI, net banking, and bank transfers. We also support popular payment gateways like Razorpay, PayU, and CCAvenue for invoice payments.'
    },
    {
      id: 7,
      category: 'technical',
      question: 'Is my data secure and backed up?',
      answer: 'Yes, we use enterprise-grade security with 256-bit SSL encryption. All data is backed up daily across multiple locations. We comply with ISO 27001 standards and follow best practices for data protection.'
    },
    {
      id: 8,
      category: 'technical',
      question: 'Can I access VanijyaSetu on mobile devices?',
      answer: 'Yes! Our platform is fully responsive and works seamlessly on all devices. We also have dedicated mobile apps for iOS and Android with features optimized for mobile use, including QR code attendance scanning.'
    }
  ];

  const filteredFaqs = faqs.filter(faq => {
    const matchesCategory = selectedCategory === 'all' || faq.category === selectedCategory;
    const matchesSearch = searchQuery === '' || 
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const supportChannels = [
    {
      icon: 'fas fa-phone',
      title: 'Phone Support',
      description: 'Speak directly with our support team',
      contact: '+91 98765 43210',
      hours: 'Mon-Fri 9AM-6PM',
      action: 'Call Now'
    },
    {
      icon: 'fas fa-envelope',
      title: 'Email Support',
      description: 'Send us your queries and get detailed responses',
      contact: 'support@vanijyasetu.com',
      hours: '24-48 hour response',
      action: 'Send Email'
    },
    {
      icon: 'fas fa-comments',
      title: 'Live Chat',
      description: 'Get instant help through our live chat',
      contact: 'Chat with us',
      hours: 'Available 24/7',
      action: 'Start Chat'
    },
    {
      icon: 'fas fa-video',
      title: 'Video Call',
      description: 'Schedule a one-on-one video consultation',
      contact: 'Book a slot',
      hours: 'By appointment',
      action: 'Schedule Call'
    }
  ];

  const toggleFaq = (faqId) => {
    setActiveFaq(activeFaq === faqId ? null : faqId);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="flex items-center space-x-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-700 to-purple-600 flex items-center justify-center text-white shadow-md shadow-indigo-200 group-hover:scale-105 transition-transform duration-200">
                <i className="fas fa-layer-group text-sm"></i>
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-black tracking-tight text-gray-900 group-hover:text-indigo-600 transition-colors leading-none">
                  Vanijya<span className="text-indigo-600">Setu</span>
                </span>
                <span className="text-[9px] uppercase tracking-wider font-extrabold text-indigo-500/80 mt-1 hidden sm:block">
                  Cloud Retail &amp; ERP
                </span>
              </div>
            </Link>
            <div className="hidden md:flex items-center space-x-8">
              <Link to="/" className="text-gray-700 hover:text-indigo-600 font-medium">Home</Link>
              <Link to="/about" className="text-gray-700 hover:text-indigo-600 font-medium">About</Link>
              <Link to="/contact" className="text-gray-700 hover:text-indigo-600 font-medium">Contact</Link>
              <Link to="/support" className="text-indigo-600 font-medium">Support</Link>
              <Link to="/login" className="text-gray-700 hover:text-indigo-600 font-medium">Login</Link>
              <Link to="/login" className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition-colors font-medium">Try for Free</Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-indigo-600 to-purple-600 py-20 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-5xl md:text-6xl font-bold mb-6">How Can We Help You?</h1>
          <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto">
            Find answers to your questions, get technical support, or connect with our team. 
            We're here to ensure your success with VanijyaSetu.
          </p>
          <div className="max-w-2xl mx-auto">
            <div className="relative">
              <input 
                type="text" 
                placeholder="Search for help..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-6 py-4 pr-12 rounded-full text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-white focus:ring-opacity-50"
              />
              <button className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-indigo-600">
                <i className="fas fa-search text-xl"></i>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Support Channels */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-6">Choose Your Support Channel</h2>
            <p className="text-xl text-gray-600">
              Multiple ways to get the help you need, when you need it
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {supportChannels.map((channel, index) => (
              <div key={index} className="bg-gray-50 rounded-xl p-6 text-center hover:shadow-lg transition-shadow">
                <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className={`${channel.icon} text-2xl text-indigo-600`}></i>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{channel.title}</h3>
                <p className="text-gray-600 mb-4 text-sm">{channel.description}</p>
                <p className="font-medium text-indigo-600 mb-2">{channel.contact}</p>
                <p className="text-xs text-gray-500 mb-4">{channel.hours}</p>
                <button className="w-full bg-indigo-600 text-white py-2 px-4 rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium">
                  {channel.action}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-6">Frequently Asked Questions</h2>
            <p className="text-xl text-gray-600">
              Find quick answers to common questions about VanijyaSetu
            </p>
          </div>

          {/* Category Filter */}
          <div className="flex flex-wrap justify-center gap-3 mb-12">
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                  selectedCategory === category.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-indigo-50'
                }`}
              >
                <i className={category.icon}></i>
                <span>{category.name}</span>
              </button>
            ))}
          </div>

          {/* FAQ List */}
          <div className="max-w-4xl mx-auto space-y-4">
            {filteredFaqs.map((faq) => (
              <div key={faq.id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <button
                  onClick={() => toggleFaq(faq.id)}
                  className="w-full p-6 text-left flex justify-between items-center hover:bg-gray-50 transition-colors"
                >
                  <h3 className="text-lg font-semibold text-gray-900 pr-4">{faq.question}</h3>
                  <i className={`fas ${activeFaq === faq.id ? 'fa-chevron-up' : 'fa-chevron-down'} text-indigo-600 flex-shrink-0`}></i>
                </button>
                {activeFaq === faq.id && (
                  <div className="px-6 pb-6">
                    <p className="text-gray-600 leading-relaxed">{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>

          {filteredFaqs.length === 0 && (
            <div className="text-center py-12">
              <i className="fas fa-search text-4xl text-gray-300 mb-4"></i>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No results found</h3>
              <p className="text-gray-600">Try adjusting your search or browse our support channels above.</p>
            </div>
          )}
        </div>
      </section>

      {/* Additional Resources */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-6">Additional Resources</h2>
            <p className="text-xl text-gray-600">
              Comprehensive guides and resources to help you succeed
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="bg-gray-50 rounded-xl p-6 hover:shadow-lg transition-shadow">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-book text-blue-600 text-xl"></i>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">User Guide</h3>
              <p className="text-gray-600 mb-4">
                Complete documentation on how to use every feature of VanijyaSetu.
              </p>
              <button className="text-indigo-600 font-medium hover:text-indigo-700">
                Read Guide <i className="fas fa-arrow-right ml-1"></i>
              </button>
            </div>

            <div className="bg-gray-50 rounded-xl p-6 hover:shadow-lg transition-shadow">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-video text-green-600 text-xl"></i>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Video Tutorials</h3>
              <p className="text-gray-600 mb-4">
                Step-by-step video guides to help you get started quickly.
              </p>
              <button className="text-indigo-600 font-medium hover:text-indigo-700">
                Watch Videos <i className="fas fa-arrow-right ml-1"></i>
              </button>
            </div>

            <div className="bg-gray-50 rounded-xl p-6 hover:shadow-lg transition-shadow">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-download text-purple-600 text-xl"></i>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Downloads</h3>
              <p className="text-gray-600 mb-4">
                Templates, import files, and other resources to get started.
              </p>
              <button className="text-indigo-600 font-medium hover:text-indigo-700">
                Browse Downloads <i className="fas fa-arrow-right ml-1"></i>
              </button>
            </div>

            <div className="bg-gray-50 rounded-xl p-6 hover:shadow-lg transition-shadow">
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-users text-yellow-600 text-xl"></i>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Community Forum</h3>
              <p className="text-gray-600 mb-4">
                Connect with other users and share tips, tricks, and best practices.
              </p>
              <button className="text-indigo-600 font-medium hover:text-indigo-700">
                Join Community <i className="fas fa-arrow-right ml-1"></i>
              </button>
            </div>

            <div className="bg-gray-50 rounded-xl p-6 hover:shadow-lg transition-shadow">
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-calendar text-red-600 text-xl"></i>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Webinars</h3>
              <p className="text-gray-600 mb-4">
                Live sessions covering advanced features and business best practices.
              </p>
              <button className="text-indigo-600 font-medium hover:text-indigo-700">
                View Schedule <i className="fas fa-arrow-right ml-1"></i>
              </button>
            </div>

            <div className="bg-gray-50 rounded-xl p-6 hover:shadow-lg transition-shadow">
              <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-headset text-indigo-600 text-xl"></i>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Professional Services</h3>
              <p className="text-gray-600 mb-4">
                Custom implementation, training, and consulting services.
              </p>
              <button className="text-indigo-600 font-medium hover:text-indigo-700">
                Learn More <i className="fas fa-arrow-right ml-1"></i>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Still Need Help */}
      <section className="py-20 bg-indigo-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">Still Need Help?</h2>
          <p className="text-xl text-indigo-100 mb-8">
            Can't find what you're looking for? Our support team is here to help.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/contact" className="bg-white text-indigo-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors">
              Contact Support
            </Link>
            <a href="mailto:support@vanijyasetu.com" className="border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-indigo-600 transition-colors">
              Email Us
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default SupportPage;