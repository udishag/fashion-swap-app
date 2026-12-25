import React from 'react';
import ProductCard from './ProductCard';
import {openStudio} from '../studio.mjs';
import { useMossScores } from '../hooks/useMossScores';
import { calculateHaversineDistance } from '../utils/geo';

const CuratedFeed = ({ products = [], user, currentUserId, onInitiateTrade, userPredictedSize = 'S' }) => {
    const safeProducts = Array.isArray(products) ? products : [];
    const { getScore, loading, error } = useMossScores({ user: user || {}, items: safeProducts });



    const userLat = user?.latitude || 43.6532;
    const userLng = user?.longitude || -79.3832;

    return (
        <div className="curated-feed" style={{ position: 'relative' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                <h2 style={{ fontSize: '2.4rem', fontWeight: '500', fontFamily: 'var(--font-display, "Fraunces", serif)', color: '#28301C', textTransform: 'lowercase', margin: 0, letterSpacing: '-0.02em' }}>
                    curated feed.
                </h2>
                {error && <span style={{ color: '#FFC3CC', backgroundColor: '#28301C', padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem' }}>ML Status: {error}</span>}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '40px 24px' }}>
                {safeProducts.map((product) => {
                    if (!product || !product.id) return null;
                    const matchData = (!loading && typeof getScore === 'function') ? getScore(product.id) : null;
                    const distanceKm = calculateHaversineDistance(userLat, userLng, product.latitude, product.longitude);
                    return (
                        <div key={product.id} style={{ display: 'flex', flexDirection: 'column' }}>
                            <ProductCard
                                product={product}
                                matchData={matchData}
                                currentUserId={currentUserId}
                                currentUserEmail={user?.email}
                                onInitiateTrade={onInitiateTrade}
                                userPredictedSize={userPredictedSize}
                                distanceKm={distanceKm}
                            />
                            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginTop:12}}>
  <button type="button" style={{background:"#354b33",color:"#fff",borderRadius:24,padding:12,border:0}} onClick={()=>openStudio(product,user || {})}>3D fit</button>
  <button type="button" style={{background:"#f2d0d7",color:"#28301C",borderRadius:24,padding:12,border:0}} onClick={()=>openStudio(product,{},"swap")}>Fair trade</button>
</div>
                        </div>
                    );
                })}
            </div>

            </div>
    );
};

export default CuratedFeed;
