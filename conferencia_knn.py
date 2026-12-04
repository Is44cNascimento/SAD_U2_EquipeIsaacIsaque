# Conferência do KNN da interface (Equipe Isaac & Isaque, SAD U2).
# Lê BASE_COMUM_SAD.xlsx, aplica o pipeline do Relatório V1 (QTD + VLR_UNIT, StandardScaler, k=3,
# test_size=0.3, random_state=42, stratify) e grava as previsões usadas na seção 4 da página.
# Uso: python conferencia_knn.py BASE_COMUM_SAD.xlsx saida.json
import openpyxl, json, numpy as np, sys
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.metrics import confusion_matrix, accuracy_score
def fix(s):
    out=b''
    for ch in s:
        try: out+=ch.encode('cp1252')
        except: out+=bytes([ord(ch)])
    return out.decode('cp850')
ws=openpyxl.load_workbook(sys.argv[1])['base tratada']
rows=[r for r in ws.iter_rows(min_row=2,max_row=20,values_only=True)]
items=[dict(codigo=r[0].strip(),descricao=fix(r[1]).strip(),descricao_original=r[1],unidade=r[2],qtd=r[3],vlr_unit=r[4],parcela=r[5],classe=r[8]) for r in rows]
X=np.array([[i['qtd'],i['vlr_unit']] for i in items],float); y=np.array([i['classe'] for i in items]); idx=np.arange(len(y))
Xtr,Xte,ytr,yte,itr,ite=train_test_split(X,y,idx,test_size=0.3,random_state=42,stratify=y)
p=make_pipeline(StandardScaler(),KNeighborsClassifier(n_neighbors=3)).fit(Xtr,ytr)
pred=p.predict(Xte)
print('train',sorted(itr.tolist()),'test',ite.tolist())
print('yte',yte.tolist(),'pred',pred.tolist(),'acc',accuracy_score(yte,pred))
print(confusion_matrix(yte,pred,labels=['A','B','C']))
sc=p[0]; print('mean',sc.mean_,'scale',sc.scale_)
allpred=p.predict(X); print('pred all',allpred.tolist())
print('custom (100,50):',p.predict([[100,50]]), '(3,800):',p.predict([[3,800]]))
json.dump(dict(items=items,train=sorted(itr.tolist()),test=ite.tolist(),ref=dict(test_pred=pred.tolist(),all_pred=allpred.tolist(),acc=accuracy_score(yte,pred),mean=sc.mean_.tolist(),scale=sc.scale_.tolist())),open(sys.argv[2],'w'),ensure_ascii=False,indent=1)
for i in items: print(i['codigo'],i['descricao'][:70])
