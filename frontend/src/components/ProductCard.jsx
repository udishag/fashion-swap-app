// ────────────────────────────────────────────────────────────────────────────
// FILE LOCATION: frontend/src/components/ProductCard.jsx (replaces existing)
// ────────────────────────────────────────────────────────────────────────────
//
// WHAT CHANGED: Imports your existing MatchScore.jsx and renders it below
// the brand/credits line. Accepts a new `matchData` prop from CuratedFeed.
// Your hover image swap behavior is completely unchanged.

// ────────────────────────────────────────────────────────────────────────────
// FILE LOCATION: frontend/src/components/ProductCard.jsx (replaces existing)
// ────────────────────────────────────────────────────────────────────────────

// ────────────────────────────────────────────────────────────────────────────
// FILE LOCATION: frontend/src/components/ProductCard.jsx
// ────────────────────────────────────────────────────────────────────────────

import React, { useState } from 'react';
import { supabase } from '../supabaseClient';

const ProductCard = ({
    product,
    matchData,
    currentUserId,
    currentUserEmail,
    onInitiateTrade,
    userPredictedSize = 'S',
    distanceKm = 2.5
}) => {
    const [hovered, setHovered] = useState(false);
    const isCreator = currentUserId && (currentUserId === product.uploaded_by || currentUserId === product.user_id);

    const canDelete = !product.is_mock && isCreator;
    const isMockOrDemo = product.is_mock || parseFloat(product.credits) === 0 || product.credits === 0;

    const handleDelete = async (e) => {
        e.stopPropagation();
        if (!window.confirm("remove this piece from your closet?")) return;

        try {
            const { error } = await supabase.from('items').delete().eq('id', product.id);
            if (error) throw error;
            window.location.reload();
        } catch (err) {
            alert("Failed to delete item.");
        }
    };

    return (
        <div
            className="product-card"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{ display: 'flex', flexDirection: 'column', position: 'relative', fontFamily: 'var(--font-body, "DM Sans", sans-serif)' }}
        >
            <div className="product-card-image-wrapper" style={{ position: 'relative', width: '100%', aspectRatio: '3/4', borderRadius: '16px', overflow: 'hidden', backgroundColor: '#F1F0EA' }}>
                <img
                    src={hovered ? (product.styledImage || product.clothImage) : product.clothImage}
                    alt={product.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform 0.5s ease', transform: hovered ? 'scale(1.03)' : 'scale(1)' }}
                />

                {canDelete && (
                    <button
                        onClick={handleDelete}
                        style={{
                            position: 'absolute', top: '16px', right: '16px',
                            background: 'rgba(252, 250, 248, 0.9)',
                            border: 'none', borderRadius: '50%',
                            width: '36px', height: '36px',
                            cursor: 'pointer', zIndex: 10,
                            boxShadow: '0 4px 12px rgba(0,0,0,0.08)'
                        }}
                    >
                        🗑️
                    </button>
                )}
            </div>

            <div className="product-card-meta" style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', flexGrow: 1 }}>

                <h4 style={{ fontSize: '1.3rem', fontFamily: 'var(--font-display, "Fraunces", serif)', color: '#28301C', margin: '0 0 6px 0', fontWeight: '500' }}>
                    {product.title}
                </h4>

                <p style={{ fontSize: '0.85rem', color: '#6B7280', margin: '0 0 16px 0', textTransform: 'lowercase' }}>
                    {product.brand} • size {product.size || '—'} • {parseFloat(product.credits).toFixed(1)} cr
                </p>

                {matchData?.match_pct != null && <p style={{color:"#536146",fontSize:12}}>Style suggestion · {matchData.match_pct}%</p>}
                {/* ACTION BUTTON */}
                <div style={{ marginTop: 'auto' }}>
                    {isMockOrDemo ? (
                        <button disabled style={{ width: '100%', padding: '14px', backgroundColor: '#E5E7EB', color: '#9CA3AF', border: 'none', borderRadius: '999px', fontSize: '0.9rem', fontWeight: '600' }}>
                            demo piece
                        </button>
                    ) : (
                        <button
                            onClick={() => onInitiateTrade(product)}
                            style={{
                                width: '100%',
                                padding: '14px',
                                backgroundColor: '#28301C', // Dark Green
                                color: '#FFC3CC', // Pink text
                                border: 'none',
                                borderRadius: '999px',
                                fontSize: '0.9rem',
                                fontWeight: '600',
                                cursor: 'pointer',
                                transition: 'transform 0.2s',
                                letterSpacing: '0.02em'
                            }}
                            onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                            onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                        >
                            draft swap
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ProductCard;
