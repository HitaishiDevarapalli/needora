'use client';

import React from 'react';
import { motion } from 'framer-motion';

interface LuxuryRevealProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}

export default function LuxuryReveal({ children, delay = 0, className = '' }: LuxuryRevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.48, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
