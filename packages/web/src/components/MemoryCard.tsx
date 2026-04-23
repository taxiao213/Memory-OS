import React from 'react';

export interface Memory {
  id: string
  date: string
  title: string
  content: string
  tags: string[]
  project?: string
  priority?: 'low' | 'medium' | 'high'
  source?: string
}

interface MemoryCardProps {
  memory: Memory;
  onClick?: () => void;
}

export const MemoryCard: React.FC<MemoryCardProps> = ({ memory, onClick }) => {
  return (
    <div 
      className="memory-card"
      onClick={onClick}
      style={{
        background: 'white',
        borderRadius: '12px',
        padding: '24px',
        marginBottom: '16px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        cursor: 'pointer',
        transition: 'all 0.2s',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.12)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)';
      }}
    >
      <div style={{ fontSize: '12px', color: '#b2bec3', marginBottom: '8px', textTransform: 'uppercase' }}>
        {memory.date}
      </div>
      
      <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '12px', color: '#2d3436' }}>
        {memory.title}
      </h3>
      
      <p style={{ fontSize: '14px', color: '#636e72', lineHeight: '1.7', marginBottom: '16px' }}>
        {memory.content.substring(0, 200)}...
      </p>
      
      {memory.tags.length > 0 && (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {memory.tags.map((tag: string) => (
            <span
              key={tag}
              style={{
                padding: '4px 12px',
                background: 'rgba(108, 92, 231, 0.1)',
                borderRadius: '100px',
                fontSize: '12px',
                color: '#6c5ce7',
                fontWeight: 500,
              }}
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
