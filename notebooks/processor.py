import pandas as pd
from pathlib import Path
import glob
import os

current_dir = (Path(__file__).resolve().parent / "../data").resolve()
pattern = os.path.join(current_dir, "*.csv")
files = glob.glob(pattern)

datasets = {}
filtered_columns = {
    'Paysim': ['step', 'type', 'amount', 'oldbalanceOrg', 'newbalanceOrig', 'oldbalanceDest', 'newbalanceDest', 'isFraud']
}

#Funcões de processamento
def process_paysim(df):
    df_encode = pd.get_dummies(df['type'], prefix='type', drop_first=True, dtype=int)
    df = pd.concat([df, df_encode], axis=1)
    df.drop('type', axis=1, inplace=True)
    df['errorBalanceOrig'] = (df['newbalanceOrig'] - (df['oldbalanceOrg'] - df['amount'])).round(2)
    df['errorBalanceDest'] = (df['newbalanceDest'] - (df['oldbalanceDest'] + df['amount'])).round(2)

    return df

#Regras por dataset
process_rules = {
    'Paysim' : process_paysim
}

for file in files:
    try:
        file_name = os.path.splitext(os.path.basename(file))[0]
        if file_name in filtered_columns:
            columns = filtered_columns[file_name]
            df = pd.read_csv(file, usecols= columns)
            if file_name in process_rules:
                df = process_rules[file_name](df)
            datasets[file_name] = df
    except Exception as e:
        print(f"Erro ao carregar {file}: {e}")

print(datasets['Paysim'])
