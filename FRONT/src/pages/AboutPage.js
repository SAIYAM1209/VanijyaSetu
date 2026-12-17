import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer';

const AboutPage = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);


  const founders = [
    {
      name: 'Saiyam',
      role: 'Co-Founder & CEO',
      bio: 'Saiyam brings over 8 years of experience in business operations and technology. He previously led product development at several fintech startups and understands the pain points of small businesses firsthand.',
      expertise: ['Business Strategy', 'Product Development', 'Team Leadership'],
      education: 'B.Tech in Computer Science, adani uni',
      linkedin: '#',
      email: 'saiyam@vanijyasetu.com'
    },
    {
      name: 'Samyak',
      role: 'Co-Founder & CTO',
      bio: 'Samyak is a seasoned technologist with expertise in building scalable SaaS platforms. He has architected solutions for enterprise clients and specializes in creating user-friendly business applications.',
      expertise: ['System Architecture', 'Full-Stack Development', 'Cloud Infrastructure'],
      education: 'B.Tech in Computer Science, adani uni',
      linkedin: '#',
      email: 'samyak@vanijyasetu.com'
    }
  ];

  const milestones = [
    {
      year: '2023',
      title: 'Company Founded',
      description: 'Saiyam and Samyak joined forces to solve business management challenges for Indian SMEs.'
    },
    {
      year: '2024',
      title: 'Platform Launch',
      description: 'Launched the first version of VanijyaSetu with core invoicing and inventory features.'
    },
    {
      year: '2025',
      title: '500+ Businesses',
      description: 'Reached 500+ active businesses managing over ₹50Cr in revenue through our platform.'
    }
  ];

  const values = [
    {
      icon: 'fas fa-lightbulb',
      title: 'Innovation',
      description: 'We constantly innovate to provide cutting-edge solutions that simplify business operations.'
    },
    {
      icon: 'fas fa-handshake',
      title: 'Trust',
      description: 'Building trust through reliable service, data security, and transparent business practices.'
    },
    {
      icon: 'fas fa-users',
      title: 'Customer-Centric',
      description: 'Every feature we build is designed with our customers\' needs at the center.'
    },
    {
      icon: 'fas fa-rocket',
      title: 'Excellence',
      description: 'Striving for excellence in every aspect of our product and service delivery.'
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
              <Link to="/about" className="text-indigo-600 font-medium">About</Link>
              <Link to="/contact" className="text-gray-700 hover:text-indigo-600 font-medium">Contact</Link>
              <Link to="/login" className="text-gray-700 hover:text-indigo-600 font-medium">Login</Link>
              <Link to="/login" className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition-colors font-medium">Try for Free</Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="company-info py-20 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-5xl md:text-6xl font-bold mb-6">About VanijyaSetu</h1>
          <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto">
            Empowering Indian businesses with smart, simple, and scalable management solutions. 
            Founded by entrepreneurs who understand the challenges of growing a business in India.
          </p>
        </div>
      </section>

      {/* Our Story */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-6">Our Story</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Every great solution starts with a problem. Ours began when we saw countless Indian businesses 
              struggling with multiple software, manual processes, and the complexity of GST compliance.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h3 className="text-3xl font-bold text-gray-900 mb-6">The Problem We Solve</h3>
              <p className="text-lg text-gray-600 mb-6">
                Indian small and medium businesses face unique challenges - complex GST requirements, 
                diverse payment methods, inventory management across multiple channels, and the need 
                for affordable yet powerful business tools.
              </p>
              <p className="text-lg text-gray-600 mb-6">
                Most businesses were either using expensive enterprise software or juggling multiple 
                disconnected tools. We knew there had to be a better way.
              </p>
              <p className="text-lg text-gray-600">
                That's why we created VanijyaSetu - a comprehensive platform that brings together 
                everything a modern Indian business needs to thrive.
              </p>
            </div>
            <div className="bg-gradient-to-br from-indigo-50 to-purple-50 p-8 rounded-2xl">
              <h4 className="text-2xl font-bold text-gray-900 mb-4">Our Mission</h4>
              <p className="text-gray-600 mb-6">
                To democratize business management technology for Indian SMEs, making enterprise-grade 
                tools accessible, affordable, and easy to use.
              </p>
              <div className="space-y-4">
                <div className="flex items-center">
                  <i className="fas fa-check-circle text-green-500 mr-3"></i>
                  <span className="text-gray-700">Simplify complex business processes</span>
                </div>
                <div className="flex items-center">
                  <i className="fas fa-check-circle text-green-500 mr-3"></i>
                  <span className="text-gray-700">Ensure GST compliance effortlessly</span>
                </div>
                <div className="flex items-center">
                  <i className="fas fa-check-circle text-green-500 mr-3"></i>
                  <span className="text-gray-700">Empower data-driven decisions</span>
                </div>
                <div className="flex items-center">
                  <i className="fas fa-check-circle text-green-500 mr-3"></i>
                  <span className="text-gray-700">Support business growth at every stage</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Founders */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-6">Meet Our Founders</h2>
            <p className="text-xl text-gray-600">
              Two entrepreneurs with a shared vision to transform how Indian businesses operate
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            {founders.map((founder, index) => (
              <div key={index} className="founder-card bg-white rounded-2xl p-8 shadow-lg">
                <div className="flex flex-col md:flex-row items-center md:items-start space-y-6 md:space-y-0 md:space-x-8">
                  <div className="flex-shrink-0">
                    <img 
                      src={founder.image} 
                      alt={founder.name}
                      className="w-32 h-32 rounded-full object-cover shadow-lg"
                    />
                  </div>
                  <div className="flex-1 text-center md:text-left">
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">{founder.name}</h3>
                    <p className="text-lg text-indigo-600 font-semibold mb-4">{founder.role}</p>
                    <p className="text-gray-600 mb-6">{founder.bio}</p>
                    
                    <div className="mb-6">
                      <h4 className="font-semibold text-gray-900 mb-2">Education</h4>
                      <p className="text-gray-600">{founder.education}</p>
                    </div>

                    <div className="mb-6">
                      <h4 className="font-semibold text-gray-900 mb-2">Expertise</h4>
                      <div className="flex flex-wrap gap-2">
                        {founder.expertise.map((skill, skillIndex) => (
                          <span key={skillIndex} className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-center md:justify-start space-x-4">
                      <a href={`mailto:${founder.email}`} className="text-gray-600 hover:text-indigo-600 transition-colors">
                        <i className="fas fa-envelope text-xl"></i>
                      </a>
                      <a href={founder.linkedin} className="text-gray-600 hover:text-indigo-600 transition-colors">
                        <i className="fab fa-linkedin text-xl"></i>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Company Values */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-6">Our Values</h2>
            <p className="text-xl text-gray-600">
              The principles that guide everything we do
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {values.map((value, index) => (
              <div key={index} className="text-center p-6">
                <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className={`${value.icon} text-2xl text-indigo-600`}></i>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{value.title}</h3>
                <p className="text-gray-600">{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Company Milestones */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-6">Our Journey</h2>
            <p className="text-xl text-gray-600">
              Key milestones in our mission to transform Indian business management
            </p>
          </div>

          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-1/2 transform -translate-x-px h-full w-0.5 bg-indigo-200"></div>
            
            {milestones.map((milestone, index) => (
              <div key={index} className={`relative flex items-center mb-12 ${index % 2 === 0 ? 'justify-start' : 'justify-end'}`}>
                <div className={`w-5/12 ${index % 2 === 0 ? 'pr-8 text-right' : 'pl-8 text-left'}`}>
                  <div className="bg-white rounded-lg p-6 shadow-lg">
                    <div className="text-2xl font-bold text-indigo-600 mb-2">{milestone.year}</div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">{milestone.title}</h3>
                    <p className="text-gray-600">{milestone.description}</p>
                  </div>
                </div>
                <div className="absolute left-1/2 transform -translate-x-1/2 w-4 h-4 bg-indigo-600 rounded-full border-4 border-white shadow"></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-20 bg-indigo-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">Ready to Join Our Story?</h2>
          <p className="text-xl text-indigo-100 mb-8">
            Be part of the revolution that's transforming how Indian businesses operate. 
            Start your journey with us today.
          </p>
          <Link to="/dashboard" className="bg-white text-indigo-600 px-12 py-4 rounded-lg text-xl font-bold hover:bg-gray-100 transition-colors shadow-lg inline-block">
            Start Your Free Trial
          </Link>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default AboutPage;