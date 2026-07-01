import React, { PropsWithChildren } from 'react';
import styles from './Main.module.css';

type MainLayoutProps = PropsWithChildren<{
  aside: React.ReactNode;
  /** Optional right-hand sidebar (AirAsia community rail). */
  rightAside?: React.ReactNode;
}>;

export const MainLayout = ({ aside, rightAside, children }: MainLayoutProps) => {
  return (
    <div className={rightAside ? styles.layoutWithRight : styles.layout}>
      <aside className={styles.layout__aside}>{aside}</aside>
      <main className={styles.layout__main}>{children}</main>
      {rightAside && <aside className={styles.layout__rightAside}>{rightAside}</aside>}
    </div>
  );
};
