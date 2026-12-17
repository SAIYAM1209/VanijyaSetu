import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer';

const TermsOfServicePage = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const lastUpdated = 'October 17, 2025';

  const sections = [
    {
      id: 'introduction',
      title: '1. Introduction and Acceptance',
      content: `
        Welcome to VanijyaSetu! These Terms of Service ("Terms") govern your access to and use of 
        the VanijyaSetu platform, including all associated services, websites, and mobile applications 
        (collectively, the "Service").
        
        By accessing or using our Service, you agree to be bound by these Terms. If you do not agree 
        with any part of these Terms, you must not access or use the Service. These Terms constitute 
        a legally binding agreement between you ("User," "you," or "your") and VanijyaSetu ("Company," 
        "we," "us," or "our").
        
        The Service is provided by:
        VanijyaSetu
        123 Business Park, Tech Hub
        Mumbai, Maharashtra 400001, India
        Email: legal@vanijyasetu.com
        
        By using our Service, you represent that you are at least 18 years old and have the legal 
        capacity to enter into these Terms. If you are using the Service on behalf of an organization, 
        you represent that you have the authority to bind that organization to these Terms.
      `
    },
    {
      id: 'definitions',
      title: '2. Definitions',
      content: `
        **"Service"** means the VanijyaSetu business management platform, including all features, 
        functionality, websites, mobile applications, and related services.
        
        **"User"** means any individual or entity that accesses or uses the Service.
        
        **"Account"** means the user account created to access and use the Service.
        
        **"Content"** means any data, information, text, images, files, or other materials uploaded, 
        submitted, stored, or displayed through the Service.
        
        **"Business Data"** means any data, information, or content related to your business operations, 
        including but not limited to customer information, invoices, inventory data, and employee records.
        
        **"Subscription"** means the paid or free plan you have selected to use the Service.
        
        **"Third-Party Services"** means any third-party products, services, or applications that 
        integrate with or are used in connection with the Service.
      `
    },
    {
      id: 'account-registration',
      title: '3. Account Registration and Security',
      content: `
        **Account Creation:**
        To use the Service, you must create an account by providing accurate and complete information. 
        You agree to maintain and promptly update your account information to keep it accurate and current.
        
        **Account Security:**
        You are responsible for maintaining the confidentiality of your account credentials, including 
        your username and password. You agree to:
        - Create a strong, unique password for your account
        - Not share your account credentials with anyone
        - Notify us immediately of any unauthorized use of your account
        - Be fully responsible for all activities that occur under your account
        
        **Account Types:**
        We offer different account types (Admin, Cashier, Inventory Manager, Employee) with varying 
        levels of access and functionality. The account owner is responsible for managing user permissions 
        and access levels within their organization.
        
        **Account Verification:**
        We may require verification of your identity or business information. You agree to provide 
        accurate verification information and consent to our verification processes.
      `
    },
    {
      id: 'use-service',
      title: '4. Use of Service',
      content: `
        **Permitted Uses:**
        You may use the Service for legitimate business purposes, including:
        - Creating and managing invoices and quotations
        - Tracking inventory and managing suppliers
        - Managing customer relationships and communications
        - Recording employee attendance and managing payroll
        - Generating business reports and analytics
        - Managing financial transactions and accounting
        
        **Prohibited Uses:**
        You agree not to use the Service for any unlawful or prohibited purposes, including:
        - Violating any applicable laws or regulations
        - Infringing upon the rights of others
        - Transmitting harmful or malicious code
        - Attempting to gain unauthorized access to the Service
        - Interfering with the operation of the Service
        - Using the Service for fraudulent or illegal activities
        - Uploading or sharing inappropriate or offensive content
        
        **Business Data:**
        You retain ownership of your Business Data. By using the Service, you grant us a license to 
        use, store, process, and display your Business Data solely for the purpose of providing and 
        improving the Service.
        
        **Data Accuracy:**
        You are responsible for the accuracy and completeness of all data you input into the Service. 
        We are not responsible for any errors or omissions in your Business Data.
      `
    },
    {
      id: 'fees-payment',
      title: '5. Fees and Payment',
      content: `
        **Subscription Plans:**
        The Service is offered through various subscription plans, which may include free and paid options. 
        Current pricing and features for each plan are available on our website and may be updated from time to time.
        
        **Payment Terms:**
        - Paid subscriptions require payment in advance
        - We accept various payment methods as indicated on our website
        - All payments are processed in Indian Rupees (₹)
        - You are responsible for any applicable taxes
        - Late payments may result in suspension or termination of your account
        
        **Free Trials:**
        We may offer free trials of paid features. At the end of the trial period, your account will automatically 
        convert to a paid subscription unless you cancel before the trial ends.
        
        **Refund Policy:**
        - Refunds are provided in accordance with our refund policy
        - Monthly subscriptions: No refunds for partial months
        - Annual subscriptions: Prorated refunds may be available
        - Refund requests must be made within 30 days of payment
        
        **Price Changes:**
        We reserve the right to change our pricing at any time. We will provide notice of any price changes 
        at least 30 days in advance. Continued use of the Service after price changes constitutes acceptance 
        of the new pricing.
      `
    },
    {
      id: 'intellectual-property',
      title: '6. Intellectual Property',
      content: `
        **Our Rights:**
        The Service and all related content, features, and functionality are owned by VanijyaSetu and 
        are protected by Indian and international copyright, trademark, patent, trade secret, and other 
        intellectual property laws.
        
        **Your Rights:**
        - You retain ownership of your Business Data
        - We grant you a limited, non-exclusive, non-transferable license to use the Service
        - This license is for your internal business purposes only
        - You may not copy, modify, distribute, sell, or lease any part of the Service
        
        **Trademarks:**
        "VanijyaSetu" and our logos are trademarks of VanijyaSetu. You may not use our trademarks 
        without our prior written permission.
        
        **Feedback:**
        If you provide us with any feedback, suggestions, or ideas about the Service, you grant us the 
        right to use such feedback without restriction or compensation to you.
      `
    },
    {
      id: 'confidentiality',
      title: '7. Confidentiality',
      content: `
        **Confidential Information:**
        Each party agrees to maintain the confidentiality of all confidential information received from 
        the other party, including but not limited to business data, technical information, and proprietary materials.
        
        **Exceptions:**
        Confidentiality obligations do not apply to information that:
        - Is or becomes publicly available through no breach of this agreement
        - Is received from a third party without breach of any confidentiality obligation
        - Is independently developed without reference to confidential information
        - Is required to be disclosed by law or legal process
        
        **Protection Measures:**
        Each party agrees to use reasonable measures to protect the confidentiality of the other party's 
        information, including measures at least as protective as those used for its own confidential information.
      `
    },
    {
      id: 'data-security',
      title: '8. Data Security and Privacy',
      content: `
        **Security Measures:**
        We implement industry-standard security measures to protect your data, including:
        - Encryption of data in transit and at rest
        - Regular security audits and vulnerability assessments
        - Access controls and authentication mechanisms
        - Secure data storage and backup procedures
        
        **Privacy Policy:**
        Our collection and use of personal information is governed by our Privacy Policy, which is 
        incorporated into these Terms by reference. Please review our Privacy Policy to understand 
        our data practices.
        
        **Data Breach Notification:**
        In the event of a data breach that affects your personal information, we will notify you 
        as required by applicable law.
        
        **Your Responsibilities:**
        You are responsible for:
        - Maintaining the security of your account credentials
        - Implementing appropriate security measures on your end
        - Complying with all applicable data protection laws
        - Notifying us of any suspected security incidents
      `
    },
    {
      id: 'third-party-services',
      title: '9. Third-Party Services',
      content: `
        **Integration:**
        The Service may integrate with or provide access to third-party services. Your use of 
        third-party services is subject to their respective terms and privacy policies.
        
        **No Responsibility:**
        We are not responsible for:
        - The content, accuracy, or availability of third-party services
        - Any damages or losses resulting from your use of third-party services
        - The privacy practices or data handling of third-party services
        
        **Your Responsibility:**
        You are responsible for reviewing and complying with the terms and policies of any 
        third-party services you access through our Service.
      `
    },
    {
      id: 'termination',
      title: '10. Termination and Suspension',
      content: `
        **Termination by You:**
        You may terminate your account at any time by following the procedures in your account settings. 
        Termination will be effective at the end of your current billing period.
        
        **Termination by Us:**
        We may terminate or suspend your account immediately for:
        - Breach of these Terms
        - Violation of applicable laws
        - Non-payment of fees
        - Suspicious or fraudulent activity
        - Abuse of the Service or other users
        
        **Effect of Termination:**
        Upon termination:
        - Your access to the Service will be discontinued
        - We may delete your account and associated data
        - You remain liable for any unpaid fees
        - Sections that should survive termination will remain in effect
        
        **Data Retention:**
        After termination, we may retain your data for a limited period as required by law or 
        for legitimate business purposes. You may request data deletion in accordance with our policies.
      `
    },
    {
      id: 'disclaimers',
      title: '11. Disclaimers and Limitations',
      content: `
        **Disclaimer of Warranties:**
        THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EITHER 
        EXPRESS OR IMPLIED. WE DISCLAIM ALL WARRANTIES, INCLUDING BUT NOT LIMITED TO:
        - WARRANTIES OF MERCHANTABILITY
        - WARRANTIES OF FITNESS FOR A PARTICULAR PURPOSE
        - WARRANTIES OF TITLE OR NON-INFRINGEMENT
        - WARRANTIES REGARDING ACCURACY, RELIABILITY, OR COMPLETENESS
        
        **Limitation of Liability:**
        TO THE MAXIMUM EXTENT PERMITTED BY LAW, WE SHALL NOT BE LIABLE FOR:
        - ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES
        - LOSS OF PROFITS, REVENUE, DATA, OR BUSINESS OPPORTUNITIES
        - DAMAGES ARISING FROM INTERRUPTION OF SERVICE
        - DAMAGES RESULTING FROM THIRD-PARTY ACTIONS
        
        **Maximum Liability:**
        OUR TOTAL LIABILITY SHALL NOT EXCEED THE AMOUNT YOU PAID FOR THE SERVICE IN THE 12 MONTHS 
        PRECEDING THE CLAIM, OR ₹10,000, WHICHEVER IS GREATER.
        
        **User Responsibilities:**
        You are responsible for:
        - The accuracy and completeness of your data
        - Compliance with all applicable laws and regulations
        - Your business decisions and actions
        - Your use of any information obtained from the Service
      `
    },
    {
      id: 'indemnification',
      title: '12. Indemnification',
      content: `
        You agree to indemnify, defend, and hold harmless VanijyaSetu and its officers, directors, 
        employees, and agents from and against any and all claims, demands, losses, liabilities, 
        damages, costs, and expenses (including reasonable attorneys' fees) arising from:
        
        - Your use of the Service
        - Your violation of these Terms
        - Your violation of any rights of another person or entity
        - Your violation of any applicable laws or regulations
        - Your Business Data or other content you provide
        - Any dispute between you and another user
        
        We reserve the right to assume the exclusive defense and control of any matter subject to 
        indemnification by you, in which case you agree to cooperate with our defense of such claim.
      `
    },
    {
      id: 'governing-law',
      title: '13. Governing Law and Dispute Resolution',
      content: `
        **Governing Law:**
        These Terms shall be governed by and construed in accordance with the laws of India, 
        without regard to its conflict of law provisions.
        
        **Jurisdiction:**
        Any disputes arising under these Terms shall be subject to the exclusive jurisdiction 
        of the courts located in Mumbai, Maharashtra, India.
        
        **Dispute Resolution:**
        - We encourage you to contact us first to resolve any disputes
        - We may consider alternative dispute resolution methods
        - Any legal action must be commenced within one year of the cause of action
        
        **International Users:**
        If you access the Service from outside India, you do so at your own risk and are 
        responsible for compliance with local laws.
      `
    },
    {
      id: 'modifications',
      title: '14. Modifications to Service and Terms',
      content: `
        **Service Modifications:**
        We reserve the right to modify, suspend, or discontinue the Service at any time, 
        with or without notice. We are not liable for any modification, suspension, or discontinuation.
        
        **Terms Modifications:**
        We may modify these Terms at any time. We will provide notice of material changes by:
        - Posting the updated Terms on our website
        - Sending email notifications to registered users
        - Displaying notices within the Service
        
        **Acceptance of Changes:**
        Your continued use of the Service after any changes to these Terms constitutes your 
        acceptance of the revised Terms. If you do not agree to the changes, you must stop using the Service.
        
        **Material Changes:**
        Material changes include modifications to:
        - Fee structures or payment terms
        - Liability limitations or disclaimers
        - Intellectual property rights
        - Data usage or privacy practices
      `
    },
    {
      id: 'miscellaneous',
      title: '15. Miscellaneous',
      content: `
        **Entire Agreement:**
        These Terms constitute the entire agreement between you and VanijyaSetu regarding the Service 
        and supersede all prior agreements and understandings.
        
        **Severability:**
        If any provision of these Terms is found to be unenforceable or invalid, that provision shall 
        be limited or eliminated to the minimum extent necessary, and the remaining provisions shall 
        remain in full force and effect.
        
        **Waiver:**
        Our failure to enforce any right or provision of these Terms shall not constitute a waiver 
        of such right or provision.
        
        **Assignment:**
        You may not assign or transfer these Terms or any rights or obligations hereunder without 
        our prior written consent. We may assign these Terms at our discretion.
        
        **Force Majeure:**
        We shall not be liable for any delay or failure to perform resulting from causes outside 
        our reasonable control, including acts of God, war, terrorism, riots, embargoes, acts of 
        civil or military authorities, fire, floods, accidents, strikes, or shortages of transportation.
        
        **Survival:**
        Sections that should survive termination include but are not limited to: Intellectual Property, 
        Confidentiality, Disclaimers, Limitation of Liability, Indemnification, and Governing Law.
      `
    },
    {
      id: 'contact',
      title: '16. Contact Information',
      content: `
        If you have any questions about these Terms of Service, please contact us:
        
        **VanijyaSetu**
        - Email: legal@vanijyasetu.com
        - Phone: +91 98765 43210
        - Address: 123 Business Park, Tech Hub, Mumbai, Maharashtra 400001, India
        
        **Legal Department:**
        - Email: legal@vanijyasetu.com
        - Phone: +91 91234 56789
        
        **Business Hours:**
        Monday - Friday: 9:00 AM - 6:00 PM IST
        
        For urgent legal matters, please contact our legal department directly.
      `
    }
  ];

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
              <Link to="/support" className="text-gray-700 hover:text-indigo-600 font-medium">Support</Link>
              <Link to="/login" className="text-gray-700 hover:text-indigo-600 font-medium">Login</Link>
              <Link to="/login" className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition-colors font-medium">Try for Free</Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-indigo-600 to-purple-600 py-20 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-5xl md:text-6xl font-bold mb-6">Terms of Service</h1>
          <p className="text-xl md:text-2xl mb-4 max-w-3xl mx-auto">
            Please read these terms carefully before using our services.
          </p>
          <p className="text-lg text-indigo-100">
            Last updated: {lastUpdated}
          </p>
        </div>
      </section>

      {/* Agreement Acceptance */}
      <section className="py-12 bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
            <div className="flex items-center justify-center mb-4">
              <i className="fas fa-exclamation-triangle text-yellow-600 text-2xl mr-3"></i>
              <h2 className="text-xl font-bold text-yellow-800">Important Notice</h2>
            </div>
            <p className="text-yellow-700">
              By accessing or using VanijyaSetu, you agree to be bound by these Terms of Service. 
              If you do not agree to these terms, please do not use our services.
            </p>
          </div>
        </div>
      </section>

      {/* Terms Content */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Table of Contents */}
          <div className="bg-gray-50 rounded-xl p-8 mb-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Table of Contents</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sections.map((section, index) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="text-indigo-600 hover:text-indigo-700 hover:underline block"
                >
                  {section.title}
                </a>
              ))}
            </div>
          </div>

          {/* Terms Sections */}
          <div className="legal-section space-y-12">
            {sections.map((section, index) => (
              <div key={section.id} id={section.id} className="scroll-mt-20">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">{section.title}</h2>
                <div className="text-gray-700 whitespace-pre-line leading-relaxed">
                  {section.content}
                </div>
              </div>
            ))}
          </div>

          {/* Key Points Summary */}
          <div className="mt-16 p-8 bg-indigo-50 rounded-xl">
            <h3 className="text-2xl font-bold text-indigo-900 mb-6">Key Terms Summary</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold text-indigo-800 mb-3">Your Responsibilities:</h4>
                <ul className="text-indigo-700 space-y-2">
                  <li className="flex items-start">
                    <i className="fas fa-check text-green-600 mr-2 mt-1 flex-shrink-0"></i>
                    <span>Provide accurate account information</span>
                  </li>
                  <li className="flex items-start">
                    <i className="fas fa-check text-green-600 mr-2 mt-1 flex-shrink-0"></i>
                    <span>Maintain account security</span>
                  </li>
                  <li className="flex items-start">
                    <i className="fas fa-check text-green-600 mr-2 mt-1 flex-shrink-0"></i>
                    <span>Pay applicable fees on time</span>
                  </li>
                  <li className="flex items-start">
                    <i className="fas fa-check text-green-600 mr-2 mt-1 flex-shrink-0"></i>
                    <span>Comply with all applicable laws</span>
                  </li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-indigo-800 mb-3">Our Commitments:</h4>
                <ul className="text-indigo-700 space-y-2">
                  <li className="flex items-start">
                    <i className="fas fa-shield-alt text-blue-600 mr-2 mt-1 flex-shrink-0"></i>
                    <span>Protect your data and privacy</span>
                  </li>
                  <li className="flex items-start">
                    <i className="fas fa-shield-alt text-blue-600 mr-2 mt-1 flex-shrink-0"></i>
                    <span>Maintain service availability</span>
                  </li>
                  <li className="flex items-start">
                    <i className="fas fa-shield-alt text-blue-600 mr-2 mt-1 flex-shrink-0"></i>
                    <span>Provide customer support</span>
                  </li>
                  <li className="flex items-start">
                    <i className="fas fa-shield-alt text-blue-600 mr-2 mt-1 flex-shrink-0"></i>
                    <span>Respect your intellectual property</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div className="mt-12 p-8 bg-gray-50 rounded-xl">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Questions About These Terms?</h3>
            <p className="text-gray-600 mb-6">
              If you have any questions about these Terms of Service or need clarification on any points, 
              please don't hesitate to contact our legal team.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">Legal Department</h4>
                <a href="mailto:legal@vanijyasetu.com" className="text-indigo-600 hover:text-indigo-700">
                  legal@vanijyasetu.com
                </a>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">Business Address</h4>
                <p className="text-gray-600">
                  123 Business Park, Tech Hub<br/>
                  Mumbai, Maharashtra 400001<br/>
                  India
                </p>
              </div>
            </div>
          </div>

          {/* Acceptance Button */}
          <div className="mt-12 text-center">
            <div className="bg-green-50 border border-green-200 rounded-lg p-6 max-w-md mx-auto">
              <p className="text-green-800 mb-4 font-medium">
                By continuing to use our services, you acknowledge that you have read and agree to these Terms of Service.
              </p>
              <Link 
                to="/dashboard" 
                className="inline-block bg-green-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors"
              >
                I Agree - Continue to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default TermsOfServicePage;