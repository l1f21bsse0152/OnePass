import React from 'react';
import { Image } from 'react-native';

const mark = require('../../assets/onepass-mark.png');

export default function OnePassMark({ size }: { size: number }) {
  return (
    <Image
      source={mark}
      style={{ width: size, height: size }}
      resizeMode="contain"
      accessible={false}
    />
  );
}
