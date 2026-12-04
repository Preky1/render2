import { useEffect, useState } from 'react';
import { getAllContent, upsertContent } from '../../services/contentService';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';

const SECTIONS = {
  hero: ['title', 'subtitle'],
  about: ['text1', 'text2'],
  stats: ['students', 'staff', 'programs', 'years'],
  contact: ['address', 'phone', 'email', 'hours'],
};

const TEXT_AREA_KEYS = new Set(['text1', 'text2']);

export default function Content() {
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);
  const [fieldStatus, setFieldStatus] = useState({});

  useEffect(() => {
    getAllContent()
      .then((res) => {
        const normalized = {};
        for (const row of res.content || []) {
          if (!normalized[row.section]) normalized[row.section] = {};
          normalized[row.section][row.key] = row.value;
        }
        setData(normalized);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function getValue(section, key) {
    return data[section]?.[key] || '';
  }

  function setValue(section, key, val) {
    setData((prev) => ({
      ...prev,
      [section]: { ...(prev[section] || {}), [key]: val },
    }));
  }

  async function handleSave(section, key) {
    const val = getValue(section, key);
    const fk = `${section}.${key}`;
    setFieldStatus((p) => ({ ...p, [fk]: 'saving' }));
    try {
      await upsertContent(section, key, val);
      setFieldStatus((p) => ({ ...p, [fk]: 'saved' }));
      setTimeout(() => setFieldStatus((p) => ({ ...p, [fk]: '' })), 2000);
    } catch (err) {
      const msg = err.response?.data?.message || 'Error';
      setFieldStatus((p) => ({ ...p, [fk]: `error:${msg}` }));
    }
  }

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="page-header"><h2>Site Content (CMS)</h2></div>
      <p style={{ color: 'var(--muted)', marginBottom: 20 }}>
        Edit public-facing content on the UNILAK landing page. Each field saves independently.
      </p>

      {Object.entries(SECTIONS).map(([section, keys]) => (
        <div key={section} className="card adm-content-section" style={{ marginBottom: 16 }}>
          <div className="adm-content-section-title">{section.charAt(0).toUpperCase() + section.slice(1)}</div>
          {keys.map((key) => {
            const fk = `${section}.${key}`;
            const status = fieldStatus[fk] || '';
            return (
              <div key={key} className="adm-content-field">
                <label>{key}</label>
                {TEXT_AREA_KEYS.has(key) ? (
                  <textarea
                    className="form-control"
                    rows={3}
                    value={getValue(section, key)}
                    onChange={(e) => setValue(section, key, e.target.value)}
                  />
                ) : (
                  <input
                    className="form-control"
                    value={getValue(section, key)}
                    onChange={(e) => setValue(section, key, e.target.value)}
                  />
                )}
                <button
                  className="btn btn-primary btn-sm"
                  style={{ whiteSpace: 'nowrap' }}
                  onClick={() => handleSave(section, key)}
                  disabled={status === 'saving'}
                >
                  {status === 'saving' ? 'Saving…' : status === 'saved' ? 'Saved ✓' : 'Save'}
                </button>
                {status.startsWith('error:') && (
                  <span style={{ color: 'red', fontSize: 12 }}>{status.replace('error:', '')}</span>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
