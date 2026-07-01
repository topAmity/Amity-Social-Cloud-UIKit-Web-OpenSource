import React, { useState } from 'react';
import useImage from '~/core/hooks/useImage';
import { useNavigation } from '~/v4/core/providers/NavigationProvider';
import useCommunitiesCollection from '~/v4/social/hooks/collections/useCommunitiesCollection';
import { useCommunityActions } from '~/v4/social/hooks/useCommunityActions';
import useSDK from '~/v4/core/hooks/useSDK';
import styles from './CommunityRightBar.module.css';

/**
 * AirAsia Rewards right rail, living inside the UIKit so it uses the real SDK.
 *
 * - Community points card → "Create a post" opens the real post-composer flow
 *   (`goToSelectPostTargetPage`), the same destination as the feed composer bar.
 * - Trending communities → real communities from the SDK, ranked by member count
 *   (the "trending" signal). Click-through to the community profile.
 * - Suggested communities → real, not-joined communities from the SDK with a
 *   working Join button (`useCommunityActions`) and click-through to the
 *   community profile.
 */

function formatCount(n?: number) {
  return Intl.NumberFormat('en', { notation: 'compact' }).format(n ?? 0);
}

function TrendingCommunityRow({ community }: { community: Amity.Community }) {
  const { goToCommunityProfilePage } = useNavigation();
  const avatarUrl = useImage({ fileId: community.avatarFileId, imageSize: 'small' });

  return (
    <div
      className={styles.rightBar__trendingRow}
      onClick={() => goToCommunityProfilePage(community.communityId)}
      role="button"
      tabIndex={0}
    >
      <div
        className={styles.rightBar__trendingThumb}
        style={avatarUrl ? { backgroundImage: `url('${avatarUrl}')` } : undefined}
      />
      <div className={styles.rightBar__trendingInfo}>
        <div className={styles.rightBar__trendingName}>{community.displayName}</div>
        <div className={styles.rightBar__trendingCountry}>
          {formatCount(community.membersCount)} members · {formatCount(community.postsCount)} posts
        </div>
      </div>
    </div>
  );
}

function SuggestedCommunityRow({
  community,
  onJoined,
}: {
  community: Amity.Community;
  onJoined: (communityId: string) => void;
}) {
  const { goToCommunityProfilePage } = useNavigation();
  const avatarUrl = useImage({ fileId: community.avatarFileId, imageSize: 'small' });
  // Remove the row as soon as the join resolves (member or pending request),
  // rather than waiting for the live collection to catch up.
  const { joinCommunity } = useCommunityActions({
    onJoinSuccess: () => onJoined(community.communityId),
  });

  return (
    <div className={styles.rightBar__suggestedRow}>
      <div
        className={styles.rightBar__suggestedThumb}
        style={avatarUrl ? { backgroundImage: `url('${avatarUrl}')` } : undefined}
        onClick={() => goToCommunityProfilePage(community.communityId)}
        role="button"
        tabIndex={0}
      />
      <div
        className={styles.rightBar__suggestedInfo}
        onClick={() => goToCommunityProfilePage(community.communityId)}
        role="button"
        tabIndex={0}
      >
        <div className={styles.rightBar__suggestedName}>{community.displayName}</div>
        <div className={styles.rightBar__suggestedMeta}>
          {Intl.NumberFormat('en', { notation: 'compact' }).format(community.membersCount ?? 0)}{' '}
          members
        </div>
      </div>
      <button
        className={styles.rightBar__joinButton}
        onClick={() => {
          // Optimistically hide immediately on click; onJoinSuccess confirms.
          onJoined(community.communityId);
          joinCommunity(community);
        }}
        type="button"
      >
        Join
      </button>
    </div>
  );
}

export const CommunityRightBar = () => {
  const { goToSelectPostTargetPage } = useNavigation();
  const { isVisitorOrBot } = useSDK();

  // Communities the user just joined this session — hidden from suggestions
  // immediately (the live collection can lag, and private joins go to "pending").
  const [joinedIds, setJoinedIds] = useState<Set<string>>(new Set());
  const handleJoined = (communityId: string) =>
    setJoinedIds((prev) => new Set(prev).add(communityId));

  // Real communities the user hasn't joined yet → "Suggested communities".
  const { communities } = useCommunitiesCollection({
    queryParams: { limit: 8, membership: 'notMember', sortBy: 'lastCreated' },
    shouldCall: !isVisitorOrBot,
  });
  const suggested = communities.filter((c) => !joinedIds.has(c.communityId)).slice(0, 4);

  // Real communities ranked by member count → "Trending communities".
  // The SDK's getCommunities sort options don't include popularity, so we fetch
  // a page and rank client-side by membersCount.
  const { communities: trendingPool } = useCommunitiesCollection({
    queryParams: { limit: 20, membership: 'all', sortBy: 'lastCreated' },
    shouldCall: !isVisitorOrBot,
  });
  const trending = [...trendingPool]
    .sort((a, b) => (b.membersCount ?? 0) - (a.membersCount ?? 0))
    .slice(0, 3);

  return (
    <div className={styles.rightBar}>
      {/* Community points */}
      <div className={styles.rightBar__points}>
        <div className={styles.rightBar__pointsGlow} />
        <div className={styles.rightBar__pointsLabel}>COMMUNITY POINTS THIS MONTH</div>
        <div className={styles.rightBar__pointsValue}>
          1,250 <span className={styles.rightBar__pointsUnit}>pts</span>
        </div>
        <div className={styles.rightBar__progress}>
          <div className={styles.rightBar__progressFill} />
        </div>
        <div className={styles.rightBar__pointsHint}>750 pts to your next reward tier</div>
        <div className={styles.rightBar__pointsCopy}>
          Earn <b>50 pts</b> per post · <b>20 pts</b> per reel · bonus when others engage.
        </div>
        <button
          className={styles.rightBar__createPost}
          onClick={() => goToSelectPostTargetPage()}
          type="button"
        >
          Create a post
        </button>
      </div>

      {/* Trending communities (real SDK data, ranked by members) */}
      {trending.length > 0 && (
        <div className={styles.rightBar__card}>
          <div className={styles.rightBar__cardTitle}>Trending communities</div>
          <div className={styles.rightBar__trendingList}>
            {trending.map((c) => (
              <TrendingCommunityRow key={c.communityId} community={c} />
            ))}
          </div>
        </div>
      )}

      {/* Suggested communities (real SDK data) */}
      {suggested.length > 0 && (
        <div className={styles.rightBar__card}>
          <div className={styles.rightBar__cardTitle}>Suggested communities</div>
          <div className={styles.rightBar__suggestedList}>
            {suggested.map((c) => (
              <SuggestedCommunityRow key={c.communityId} community={c} onJoined={handleJoined} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CommunityRightBar;
