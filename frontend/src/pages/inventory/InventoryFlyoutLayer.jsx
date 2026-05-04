import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export default function InventoryFlyoutLayer({
  inventoryTransferFlyout,
  inventoryMapL2RFlyout,
  onTransferFlyoutComplete,
  onMapFlyoutComplete,
}) {
  return (
    <>
      <AnimatePresence>
        {inventoryTransferFlyout && (
          <motion.div
            key={inventoryTransferFlyout.key}
            aria-hidden
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 240,
              pointerEvents: 'none',
            }}
          >
            <motion.div
              initial={{
                x: inventoryTransferFlyout.fromX - 28,
                y: inventoryTransferFlyout.fromY - 28,
                scale: 0.55,
                rotate: -6,
              }}
              animate={{
                x: inventoryTransferFlyout.toX - 28,
                y: inventoryTransferFlyout.toY - 28,
                scale: 1,
                rotate: 0,
              }}
              transition={{
                type: 'spring',
                stiffness: 280,
                damping: 20,
                mass: 0.68,
              }}
              onAnimationComplete={onTransferFlyoutComplete}
              title={inventoryTransferFlyout.label}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: 56,
                height: 56,
                borderRadius: 16,
                display: 'grid',
                placeItems: 'center',
                background: 'linear-gradient(145deg, rgba(56, 189, 248, 0.95) 0%, rgba(37, 99, 235, 0.92) 100%)',
                border: '1px solid rgba(191, 219, 254, 0.45)',
                boxShadow: '0 10px 28px rgba(37, 99, 235, 0.45), 0 0 18px rgba(56, 189, 248, 0.4)',
              }}
            >
              <ArrowLeft size={24} color="#f8fafc" strokeWidth={2.4} aria-hidden />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {inventoryMapL2RFlyout && (
          <motion.div
            key={inventoryMapL2RFlyout.key}
            aria-hidden
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 241,
              pointerEvents: 'none',
            }}
          >
            <motion.div
              initial={{
                x: inventoryMapL2RFlyout.fromX - 28,
                y: inventoryMapL2RFlyout.fromY - 28,
                scale: 0.55,
                rotate: 6,
              }}
              animate={{
                x: inventoryMapL2RFlyout.toX - 28,
                y: inventoryMapL2RFlyout.toY - 28,
                scale: 1,
                rotate: 0,
              }}
              transition={{
                type: 'spring',
                stiffness: 280,
                damping: 20,
                mass: 0.68,
              }}
              onAnimationComplete={onMapFlyoutComplete}
              title={inventoryMapL2RFlyout.label}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: 56,
                height: 56,
                borderRadius: 16,
                display: 'grid',
                placeItems: 'center',
                background: 'linear-gradient(145deg, rgba(52, 211, 153, 0.95) 0%, rgba(16, 185, 129, 0.88) 45%, rgba(5, 150, 105, 0.92) 100%)',
                border: '1px solid rgba(187, 247, 208, 0.5)',
                boxShadow: '0 10px 28px rgba(16, 185, 129, 0.4), 0 0 18px rgba(52, 211, 153, 0.35)',
              }}
            >
              <ArrowRight size={24} color="#f0fdf4" strokeWidth={2.4} aria-hidden />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
