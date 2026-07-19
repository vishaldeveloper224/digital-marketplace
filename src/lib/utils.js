import React from 'react';

export function parseFullName(fullName) {
  if (!fullName) return { name: 'User', visibleBadges: [], hasCustomBadges: false };
  const parts = fullName.split('|');
  const name = parts[0] || 'User';
  const visibleBadges = parts[1] ? parts[1].split(',') : [];
  return { name, visibleBadges, hasCustomBadges: parts.length > 1 };
}

export function renderBlueTick(visibleBadges) {
  if (!visibleBadges || !visibleBadges.includes('blue_tick')) return null;
  return React.createElement(
    'span',
    {
      className: 'inline-flex items-center justify-center bg-blue-500 text-white rounded-full w-3.5 h-3.5 ml-1.5 flex-shrink-0 align-middle',
      title: 'Verified Creator',
      style: { minWidth: '14px' }
    },
    React.createElement(
      'svg',
      {
        className: 'w-2 h-2',
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: '4.5',
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
      },
      React.createElement('polyline', { points: '20 6 9 17 4 12' })
    )
  );
}

export function getSellerRating(sellerNameOrId) {
  const ratings = JSON.parse(localStorage.getItem('digimarket_ratings') || '[]');
  const sellerRatings = ratings.filter(
    (r) => r.seller_id === sellerNameOrId || r.seller_name === sellerNameOrId
  );
  if (sellerRatings.length === 0) {
    return { rating: 5.0, count: 0 };
  }
  const sum = sellerRatings.reduce((acc, curr) => acc + curr.rating, 0);
  return {
    rating: (sum / sellerRatings.length).toFixed(1),
    count: sellerRatings.length,
  };
}

export function submitSellerRating(ratingData) {
  const ratings = JSON.parse(localStorage.getItem('digimarket_ratings') || '[]');
  const existsIdx = ratings.findIndex((r) => r.order_id === ratingData.order_id);
  if (existsIdx !== -1) {
    ratings[existsIdx] = ratingData;
  } else {
    ratings.push(ratingData);
  }
  localStorage.setItem('digimarket_ratings', JSON.stringify(ratings));
}
