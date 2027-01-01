import React, { useEffect, useRef, useState } from 'react';
import { FlatList, Image, useWindowDimensions, View } from 'react-native';
import { CARD_SHADOW } from '../constants/theme';

const BANNERS = [
  require('../../assets/banner1.jpg'),
  require('../../assets/banner2.jpg'),
  require('../../assets/banner3.jpg'),
  require('../../assets/banner4.jpg'),
];

export default function BannerSlider() {
  const { width } = useWindowDimensions();
  const cardWidth = Math.max(width - 32, 240);
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef(null);
  const activeIndexRef = useRef(0);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    const timer = setInterval(() => {
      if (isDraggingRef.current) return;
      const nextIndex = (activeIndexRef.current + 1) % BANNERS.length;
      activeIndexRef.current = nextIndex;
      setActiveIndex(nextIndex);
      listRef.current?.scrollToIndex({ index: nextIndex, animated: true });
    }, 3500);

    return () => clearInterval(timer);
  }, []);

  const handleMomentumScrollEnd = (event) => {
    isDraggingRef.current = false;
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / cardWidth);
    const bounded = Math.max(0, Math.min(BANNERS.length - 1, index));
    activeIndexRef.current = bounded;
    setActiveIndex(bounded);
  };

  return (
    <View className="mb-4">
      <FlatList
        ref={listRef}
        data={BANNERS}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(_, idx) => `banner-${idx}`}
        onScrollBeginDrag={() => {
          isDraggingRef.current = true;
        }}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        onScrollToIndexFailed={() => {}}
        getItemLayout={(_, index) => ({
          length: cardWidth,
          offset: cardWidth * index,
          index,
        })}
        renderItem={({ item }) => (
          <View
            style={[{ width: cardWidth }, CARD_SHADOW]}
            className="h-44 rounded-xl overflow-hidden bg-surface-card border border-surface-border"
          >
            <Image source={item} className="w-full h-full" resizeMode="cover" />
          </View>
        )}
      />

      <View className="flex-row justify-center items-center mt-2.5 gap-1.5">
        {BANNERS.map((_, idx) => {
          const isActive = idx === activeIndex;
          return (
            <View
              key={`dot-${idx}`}
              className={`h-2 rounded-full ${
                isActive ? 'w-5 bg-primary' : 'w-2 bg-ink/25'
              }`}
            />
          );
        })}
      </View>
    </View>
  );
}
