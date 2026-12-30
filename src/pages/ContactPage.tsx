import {
  CheckCircle2,
  Clock,
  Copy,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useShop } from '../context/ShopContext.tsx';
import { createId, formatFullDateTime } from '../utils/format.ts';

interface InquiryItem {
  id: string;
  date: string;
  name: string;
  phone: string;
  topic: string;
  message: string;
}

const INQUIRY_STORAGE_KEY = 'lala_store_inquiries_v1';

const TOPICS = [
  'General Question',
  'Bulk / Event Sweet Order',
  'Gift Box / Hamper Inquiry',
  'Product Availability',
  'Feedback / Complaint',
];

function loadInquiries(): InquiryItem[] {
  try {
    const raw = localStorage.getItem(INQUIRY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as InquiryItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function ContactPage() {
  const { state, notify } = useShop();
  const { settings } = state;

  const [inquiries, setInquiries] = useState<InquiryItem[]>(loadInquiries);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(INQUIRY_STORAGE_KEY, JSON.stringify(inquiries));
    } catch {
      // Ignore storage quota errors
    }
  }, [inquiries]);

  const copyText = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      notify(`${label} copied to clipboard`, 'info');
    } catch {
      notify(`Could not copy ${label}`, 'error');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) {
      notify('Please enter your name and message', 'error');
      return;
    }

    const entry: InquiryItem = {
      id: createId('inq'),
      date: new Date().toISOString(),
      name: name.trim(),
      phone: phone.trim(),
      topic,
      message: message.trim(),
    };

    setInquiries((prev) => [entry, ...prev]);
    setName('');
    setPhone('');
    setTopic(TOPICS[0]);
    setMessage('');
    setSubmitted(true);
    notify('Inquiry saved successfully');
    window.setTimeout(() => setSubmitted(false), 4000);
  };

  const handleDeleteInquiry = (id: string) => {
    setInquiries((prev) => prev.filter((item) => item.id !== id));
    notify('Inquiry removed', 'info');
  };

  const storeEmail = 'info@lalageneralstore.pk';

  return (
    <div className="stack-lg">
      {/* Contact Info Cards */}
      <div className="grid-kpi">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Phone / WhatsApp</span>
            <span className="kpi-icon green">
              <Phone size={17} />
            </span>
          </div>
          <div style={{ fontSize: 17, fontWeight: 700 }} className="tabular">
            {settings.phone || 'Not set'}
          </div>
          <div className="row" style={{ gap: 6 }}>
            {settings.phone && (
              <>
                <a
                  href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                  className="btn btn-soft btn-sm"
                  style={{ textDecoration: 'none' }}
                >
                  Call
                </a>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => copyText('Phone number', settings.phone)}
                >
                  <Copy size={13} /> Copy
                </button>
              </>
            )}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Store Address</span>
            <span className="kpi-icon orange">
              <MapPin size={17} />
            </span>
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.45 }}>
            {settings.address || 'Update your address in Settings'}
          </div>
          {settings.address && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ alignSelf: 'flex-start', paddingLeft: 0 }}
              onClick={() => copyText('Address', settings.address)}
            >
              <Copy size={13} /> Copy Address
            </button>
          )}
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Email</span>
            <span className="kpi-icon blue">
              <Mail size={17} />
            </span>
          </div>
          <div style={{ fontSize: 14.5, fontWeight: 700, wordBreak: 'break-word' }}>
            {storeEmail}
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ alignSelf: 'flex-start', paddingLeft: 0 }}
            onClick={() => copyText('Email', storeEmail)}
          >
            <Copy size={13} /> Copy Email
          </button>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Opening Hours</span>
            <span className="kpi-icon gold">
              <Clock size={17} />
            </span>
          </div>
          <div style={{ fontSize: 15, fontWeight: 700 }}>8:00 AM – 10:00 PM</div>
          <div className="kpi-meta">Open 7 days a week (Mon – Sun)</div>
        </div>
      </div>

      {/* Form + Store Hours / Inquiries */}
      <div className="grid-dash">
        <form className="card card-pad stack" onSubmit={handleSubmit}>
          <div>
            <h3 className="card-title">Send a Message or Order Inquiry</h3>
            <p className="card-subtitle">
              Log customer questions, bulk sweet requests, or feedback for {settings.shopName}
            </p>
          </div>

          {submitted && (
            <div
              className="row"
              style={{
                background: 'var(--success-soft)',
                color: 'var(--success)',
                border: '1px solid #bfe4cf',
                padding: '10px 13px',
                borderRadius: 9,
                fontSize: 13.5,
                fontWeight: 600,
              }}
            >
              <CheckCircle2 size={17} />
              Thank you! Your message has been saved under Recent Inquiries.
            </div>
          )}

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="contact-name">Your Name *</label>
              <input
                id="contact-name"
                className="input"
                placeholder="e.g. Ali Hassan"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="contact-phone">Phone / WhatsApp</label>
              <input
                id="contact-phone"
                className="input"
                placeholder="e.g. 0300 1234567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="contact-topic">Subject / Inquiry Type</label>
            <select
              id="contact-topic"
              className="select"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            >
              {TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="contact-msg">Message *</label>
            <textarea
              id="contact-msg"
              className="textarea"
              style={{ minHeight: 110 }}
              placeholder="Write your question, sweet quantities, event date, or feedback..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>

          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary btn-lg">
              <Send size={16} /> Send Message
            </button>
          </div>
        </form>

        <div className="stack">
          {/* Hours & Quick Notes */}
          <div className="card card-pad stack-sm" style={{ gap: 10 }}>
            <h3 className="card-title">Visit &amp; Timing Details</h3>
            <div className="stack-sm" style={{ gap: 7, fontSize: 13.5 }}>
              <div className="row-between">
                <span className="text-muted">Monday – Thursday</span>
                <strong>8:00 AM – 10:00 PM</strong>
              </div>
              <div className="row-between">
                <span className="text-muted">Friday</span>
                <strong>8:00 AM – 10:30 PM</strong>
              </div>
              <div className="row-between">
                <span className="text-muted">Saturday – Sunday</span>
                <strong>8:30 AM – 10:30 PM</strong>
              </div>
              <div
                className="row-between"
                style={{ borderTop: '1px solid var(--border)', paddingTop: 8, marginTop: 2 }}
              >
                <span className="text-muted">Bulk Order Notice</span>
                <span className="badge badge-amber">24 hrs advance</span>
              </div>
            </div>
          </div>

          {/* Saved Inquiries */}
          <div className="card">
            <div className="card-header">
              <div className="row" style={{ gap: 8 }}>
                <MessageSquare size={16} color="var(--primary)" />
                <h3 className="card-title">Recent Inquiries ({inquiries.length})</h3>
              </div>
            </div>
            <div className="card-pad stack-sm">
              {inquiries.length === 0 ? (
                <div className="empty-state" style={{ padding: '20px 10px' }}>
                  <MessageSquare size={22} />
                  <div style={{ fontSize: 13 }}>No messages submitted yet.</div>
                </div>
              ) : (
                inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: 'var(--surface-alt)',
                      border: '1px solid var(--border)',
                    }}
                    className="stack-sm"
                  >
                    <div className="row-between">
                      <div>
                        <span style={{ fontWeight: 700, fontSize: 13.5 }}>{inq.name}</span>
                        {inq.phone && (
                          <span className="text-muted tabular" style={{ fontSize: 12, marginLeft: 6 }}>
                            {inq.phone}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        style={{ padding: 3 }}
                        onClick={() => handleDeleteInquiry(inq.id)}
                        aria-label="Delete inquiry"
                      >
                        <Trash2 size={14} color="var(--danger)" />
                      </button>
                    </div>
                    <div className="row-wrap" style={{ gap: 6 }}>
                      <span className="badge badge-orange">{inq.topic}</span>
                      <span className="text-muted" style={{ fontSize: 11 }}>
                        {formatFullDateTime(inq.date)}
                      </span>
                    </div>
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                      {inq.message}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
