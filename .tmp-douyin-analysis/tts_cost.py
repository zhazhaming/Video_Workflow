# -*- coding: utf-8 -*-
price = 0.6  # 元/kWh
idle, infer, train = 60, 180, 280  # W
def cost(w, hours):
    return w / 1000 * hours * price

print('24h idle/day/month', round(cost(idle, 24), 2), round(cost(idle, 24) * 30, 1))
print('24h infer/day/month', round(cost(infer, 24), 2), round(cost(infer, 24) * 30, 1))
print('1 video 20s', round(cost(infer, 20 / 3600), 5), 'month30', round(cost(infer, 20 / 3600) * 30, 3))
print('weekly batch 7x30s + 10min overhead = 13.5min', round(cost(infer, 13.5 / 60), 4), 'month', round(cost(infer, 13.5 / 60) * 4.3, 3))
print('train 2h', round(cost(train, 2), 3), 'train 3h', round(cost(train, 3), 3))
print('doubao year daily', 138 + 3 / 10000 * 400 * 365)
print('doubao 200 vids', 138 + 3 / 10000 * 400 * 200)
print('cosyvoice month', 0.02 * 30, 'year', 0.02 * 365)
print('eleven month est', 0.63 * 30, 'year', 0.63 * 365)
print('local on-demand year', round(cost(infer, 20 / 3600) * 365 + cost(train, 3), 2))
