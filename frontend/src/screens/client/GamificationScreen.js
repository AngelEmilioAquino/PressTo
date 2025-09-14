import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { gamificationService } from '../../services/api';

export default function GamificationScreen() {
  const [userStats, setUserStats] = useState({ points: 0, level: 'bronce', transactions: [], activeCoupons: [] });
  const [rewards, setRewards] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [activeTab, setActiveTab] = useState('rewards');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [pointsResponse, rewardsResponse, leaderboardResponse] = await Promise.all([
        gamificationService.getUserPoints(),
        gamificationService.getRewards(),
        gamificationService.getLeaderboard()
      ]);

      setUserStats(pointsResponse.data);
      setRewards(rewardsResponse.data.rewards);
      setLeaderboard(leaderboardResponse.data.leaderboard);
    } catch (error) {
      console.error('Error loading gamification data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleRedeemReward = async (rewardId) => {
    try {
      const response = await gamificationService.redeemReward(rewardId);
      Alert.alert(
        '¡Recompensa Canjeada!',
        `Código: ${response.data.couponCode}\nDescuento: ${response.data.discount}%\nVálido hasta: ${new Date(response.data.expiresAt).toLocaleDateString()}`,
        [{ text: 'OK', onPress: () => loadData() }]
      );
    } catch (error) {
      Alert.alert('Error', 'No se pudo canjear la recompensa');
    }
  };

  const getLevelColor = (level) => {
    const colors = {
      'bronce': '#CD7F32',
      'plata': '#C0C0C0',
      'oro': '#FFD700',
      'vip': '#FF6B6B'
    };
    return colors[level] || '#CD7F32';
  };

  const getLevelIcon = (level) => {
    const icons = {
      'bronce': '🥉',
      'plata': '🥈',
      'oro': '🥇',
      'vip': '👑'
    };
    return icons[level] || '🥉';
  };

  const renderRewards = () => (
    <View style={styles.tabContent}>
      {rewards.map((reward) => (
        <View key={reward.id} style={styles.rewardCard}>
          <View style={styles.rewardHeader}>
            <Text style={styles.rewardName}>{reward.name}</Text>
            <Text style={styles.rewardDiscount}>{reward.discount_percentage}% OFF</Text>
          </View>
          <Text style={styles.rewardDescription}>{reward.description}</Text>
          <View style={styles.rewardFooter}>
            <Text style={styles.rewardPoints}>{reward.points_required} puntos</Text>
            <TouchableOpacity
              style={[
                styles.redeemButton,
                !reward.can_redeem && styles.redeemButtonDisabled
              ]}
              onPress={() => handleRedeemReward(reward.id)}
              disabled={!reward.can_redeem}
            >
              <Text style={[
                styles.redeemButtonText,
                !reward.can_redeem && styles.redeemButtonTextDisabled
              ]}>
                {reward.can_redeem ? 'Canjear' : 'Insuficientes'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </View>
  );

  const renderCoupons = () => (
    <View style={styles.tabContent}>
      {userStats.activeCoupons.length > 0 ? (
        userStats.activeCoupons.map((coupon) => (
          <View key={coupon.id} style={styles.couponCard}>
            <View style={styles.couponHeader}>
              <Text style={styles.couponName}>{coupon.reward_name}</Text>
              <Text style={styles.couponDiscount}>{coupon.discount_percentage}% OFF</Text>
            </View>
            <Text style={styles.couponCode}>Código: {coupon.code}</Text>
            <Text style={styles.couponExpiry}>
              Válido hasta: {new Date(coupon.expires_at).toLocaleDateString()}
            </Text>
          </View>
        ))
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🎁</Text>
          <Text style={styles.emptyText}>No tienes cupones activos</Text>
          <Text style={styles.emptySubtext}>Canjea recompensas para obtener cupones</Text>
        </View>
      )}
    </View>
  );

  const renderLeaderboard = () => (
    <View style={styles.tabContent}>
      {leaderboard.map((user, index) => (
        <View key={index} style={styles.leaderboardItem}>
          <View style={styles.leaderboardRank}>
            <Text style={styles.rankNumber}>#{user.rank}</Text>
          </View>
          <View style={styles.leaderboardInfo}>
            <Text style={styles.leaderboardName}>{user.full_name}</Text>
            <View style={styles.leaderboardLevel}>
              <Text style={styles.levelIcon}>{getLevelIcon(user.level)}</Text>
              <Text style={[styles.levelText, { color: getLevelColor(user.level) }]}>
                {user.level.toUpperCase()}
              </Text>
            </View>
          </View>
          <Text style={styles.leaderboardPoints}>{user.points} pts</Text>
        </View>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header Stats */}
        <View style={styles.header}>
          <View style={[styles.levelCard, { backgroundColor: getLevelColor(userStats.level) }]}>
            <Text style={styles.levelIcon}>{getLevelIcon(userStats.level)}</Text>
            <Text style={styles.levelTitle}>{userStats.level.toUpperCase()}</Text>
          </View>
          <View style={styles.pointsCard}>
            <Text style={styles.pointsValue}>{userStats.points}</Text>
            <Text style={styles.pointsLabel}>Puntos</Text>
          </View>
        </View>

        {/* Recent Transactions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Actividad Reciente</Text>
          {userStats.transactions.slice(0, 3).map((transaction) => (
            <View key={transaction.id} style={styles.transactionItem}>
              <Text style={styles.transactionDescription}>{transaction.description}</Text>
              <Text style={[
                styles.transactionPoints,
                { color: transaction.points > 0 ? '#059669' : '#EF4444' }
              ]}>
                {transaction.points > 0 ? '+' : ''}{transaction.points} pts
              </Text>
            </View>
          ))}
        </View>

        {/* Tabs */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'rewards' && styles.activeTab]}
            onPress={() => setActiveTab('rewards')}
          >
            <Text style={[styles.tabText, activeTab === 'rewards' && styles.activeTabText]}>
              Recompensas
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'coupons' && styles.activeTab]}
            onPress={() => setActiveTab('coupons')}
          >
            <Text style={[styles.tabText, activeTab === 'coupons' && styles.activeTabText]}>
              Mis Cupones
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'leaderboard' && styles.activeTab]}
            onPress={() => setActiveTab('leaderboard')}
          >
            <Text style={[styles.tabText, activeTab === 'leaderboard' && styles.activeTabText]}>
              Ranking
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tab Content */}
        {activeTab === 'rewards' && renderRewards()}
        {activeTab === 'coupons' && renderCoupons()}
        {activeTab === 'leaderboard' && renderLeaderboard()}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 16,
  },
  levelCard: {
    flex: 1,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  levelIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  levelTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  pointsCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  pointsValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#3B82F6',
    marginBottom: 4,
  },
  pointsLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  transactionDescription: {
    fontSize: 14,
    color: '#4B5563',
    flex: 1,
  },
  transactionPoints: {
    fontSize: 14,
    fontWeight: '600',
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#3B82F6',
  },
  tabText: {
    fontSize: 14,
    color: '#6B7280',
  },
  activeTabText: {
    color: '#3B82F6',
    fontWeight: '600',
  },
  tabContent: {
    paddingHorizontal: 20,
  },
  rewardCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  rewardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  rewardName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
  },
  rewardDiscount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#059669',
  },
  rewardDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  rewardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rewardPoints: {
    fontSize: 14,
    color: '#4B5563',
  },
  redeemButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  redeemButtonDisabled: {
    backgroundColor: '#E5E7EB',
  },
  redeemButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  redeemButtonTextDisabled: {
    color: '#9CA3AF',
  },
  couponCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#059669',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  couponHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  couponName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  couponDiscount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#059669',
  },
  couponCode: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B82F6',
    marginBottom: 4,
  },
  couponExpiry: {
    fontSize: 12,
    color: '#6B7280',
  },
  leaderboardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  leaderboardRank: {
    width: 40,
    alignItems: 'center',
  },
  rankNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4B5563',
  },
  leaderboardInfo: {
    flex: 1,
    marginLeft: 16,
  },
  leaderboardName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  leaderboardLevel: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  levelText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  leaderboardPoints: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B82F6',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
});
