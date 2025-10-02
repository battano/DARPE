// App.js - MVP Reunião de Evangelização (React Native + Expo)
// Instruções rápidas:
// 1) Crie um projeto expo: npx create-expo-app meu-formulario
// 2) Substitua o conteúdo de App.js pelo conteúdo deste arquivo
// 3) Instale dependências: expo install @react-native-async-storage/async-storage @react-native-picker/picker
// 4) Rode: npm start (ou expo start) e abra no Expo Go

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Picker } from '@react-native-picker/picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { TextInputMask } from 'react-native-masked-text';
import ViewShot from 'react-native-view-shot';

// Lista reduzida de livros da Bíblia para autocomplete (exemplo)
const BIBLIA = [
  'Gênesis','Êxodo','Levítico','Números','Deuteronômio','Josué','Juízes','Rute','1 Samuel','2 Samuel',
  '1 Reis','2 Reis','1 Crônicas','2 Crônicas','Esdras','Neemias','Ester','Jó','Salmos','Provérbios',
  'Eclesiastes','Cantares','Isaías','Jeremias','Lamentações','Ezequiel','Daniel','Oseias','Joel','Amós',
  'Obadias','Jonas','Miquéias','Naum','Habacuque','Sofonias','Ageu','Zacarias','Malaquias','Mateus','Marcos',
  'Lucas','João','Atos','Romanos','1 Coríntios','2 Coríntios','Gálatas','Efésios','Filipenses','Colossenses',
  '1 Tessalonicenses','2 Tessalonicenses','1 Timóteo','2 Timóteo','Tito','Filemom','Hebreus','Tiago','1 Pedro','2 Pedro','1 João','2 João','3 João','Judas','Apocalipse'
];

const STORAGE_KEY = '@reuniao_rascunho_v1';
const HISTORY_KEYS = {
  cidades: '@hist_cidades_v1',
  locais: '@hist_locais_v1',
  atendidos: '@hist_atendidos_v1',
  musicos: '@hist_musicos_v1',
};

export default function App() {
  const reportRef = React.useRef(null);
  const [focusedField, setFocusedField] = useState(null);

  const [setor, setSetor] = useState('SETOR 4');
  const [cidade, setCidade] = useState('');
  const [local, setLocal] = useState('');
  const [data, setData] = useState('');
  const [horaInicio, setHoraInicio] = useState('');
  const [horaFim, setHoraFim] = useState('');
  
  const [hinos, setHinos] = useState([]);
  const [palavra, setPalavra] = useState('');
  const [capitulo, setCapitulo] = useState('');
  const [versiculo, setVersiculo] = useState('');
  const [participantes, setParticipantes] = useState('');
  const [atendidoPor, setAtendidoPor] = useState('');
  const [musicos, setMusicos] = useState([]);
  const [irmas, setIrmas] = useState([]);
  const [visitas, setVisitas] = useState('');
  const [obs, setObs] = useState('');

  // UI helpers
  const [showHinoModal, setShowHinoModal] = useState(false);
  const [hinoInput, setHinoInput] = useState('');

  const [showPessoaModal, setShowPessoaModal] = useState(false);
  const [pessoaInput, setPessoaInput] = useState('');
  const [pessoaTarget, setPessoaTarget] = useState('musicos'); // or 'irmas'

  // Autocomplete / history
  const [histCidades, setHistCidades] = useState([]);
  const [histLocais, setHistLocais] = useState([]);
  const [histAtendidos, setHistAtendidos] = useState([]);
  const [histMusicos, setHistMusicos] = useState([]);

  const [bibliaSuggestions, setBibliaSuggestions] = useState([]);

  const viewShotRef = React.useRef();

  // Load draft and histories on mount
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const obj = JSON.parse(raw);
          // restore fields safely
          setSetor(obj.setor || 'SETOR 4');
          setCidade(obj.cidade || '');
          setLocal(obj.local || '');
          setData(obj.data || '');
          setHoraInicio(obj.horaInicio || '');
          setHoraFim(obj.horaFim || '');
          setHinos(obj.hinos || []);
          setPalavra(obj.palavra || '');
          setCapitulo(obj.capitulo || '');
          setVersiculo(obj.versiculo || '');
          setParticipantes(obj.participantes || '');
          setAtendidoPor(obj.atendidoPor || '');
          setMusicos(obj.musicos || []);
          setIrmas(obj.irmas || []);
          setVisitas(obj.visitas || '');
          setObs(obj.obs || '');
        }

        const c = await AsyncStorage.getItem(HISTORY_KEYS.cidades);
        if (c) setHistCidades(JSON.parse(c));
        const l = await AsyncStorage.getItem(HISTORY_KEYS.locais);
        if (l) setHistLocais(JSON.parse(l));
        const a = await AsyncStorage.getItem(HISTORY_KEYS.atendidos);
        if (a) setHistAtendidos(JSON.parse(a));
        const m = await AsyncStorage.getItem(HISTORY_KEYS.musicos);
        if (m) setHistMusicos(JSON.parse(m));
      } catch (e) {
        console.warn('Erro ao carregar rascunho/histórico', e);
      }
    })();
  }, []);

  // Save draft
  const saveDraft = async () => {
    const obj = {
      setor, cidade, local, data, horaInicio, horaFim, hinos,
      palavra, capitulo, versiculo, participantes, atendidoPor,
      musicos, irmas, visitas, obs
    };
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(obj));

      // update histories
      await pushHistory(HISTORY_KEYS.cidades, cidade, setHistCidades);
      await pushHistory(HISTORY_KEYS.locais, local, setHistLocais);
      await pushHistory(HISTORY_KEYS.atendidos, atendidoPor, setHistAtendidos);

      Alert.alert('Rascunho salvo', 'Seu rascunho foi salvo localmente no aparelho.');
    } catch (e) {
      console.warn('Erro ao salvar rascunho', e);
      Alert.alert('Erro', 'Não foi possível salvar o rascunho.');
    }
  };

  const pushHistory = async (key, value, setter) => {
    if (!value || value.trim() === '') return;
    try {
      const raw = await AsyncStorage.getItem(key);
      let arr = raw ? JSON.parse(raw) : [];
      // avoid duplicates, keep recent first
      arr = arr.filter(x => x !== value);
      arr.unshift(value);
      if (arr.length > 20) arr = arr.slice(0, 20);
      await AsyncStorage.setItem(key, JSON.stringify(arr));
      setter(arr);
    } catch (e) {
      console.warn('erro hist', e);
    }
  }

  const clearAll = () => {
    Alert.alert(
      'Confirmação',
      'Deseja realmente limpar todos os campos?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Limpar', style: 'destructive', onPress: () => doClear() }
      ]
    );
  }
  const doClear = async () => {
    setSetor('SETOR 4'); setCidade(''); setLocal(''); setData(''); setHoraInicio(''); setHoraFim('');
    setHinos([]); setPalavra(''); setCapitulo(''); setVersiculo(''); setParticipantes(''); setAtendidoPor('');
    setMusicos([]); setIrmas([]); setVisitas(''); setObs('');
    // remove draft
    await AsyncStorage.removeItem(STORAGE_KEY);
    Alert.alert('Limpo', 'Todos os campos foram limpos.');
  }

  // Hinos modal actions
  const addHino = () => {
    const v = hinoInput.trim();
    if (!v) return;
    setHinos(prev => [...prev, v]);
    setHinoInput('');
    setShowHinoModal(false);
  }

  const removeHinoAt = (i) => {
    setHinos(prev => prev.filter((_, idx) => idx !== i));
  }

  // Pessoas modal (músicos / irmãs)
  const addPessoa = async () => {
    const v = pessoaInput.trim();
    if (!v) return;
    if (pessoaTarget === 'musicos') {
      setMusicos(prev => [...prev, v]);
      await pushHistory(HISTORY_KEYS.musicos, v, setHistMusicos);
    } else {
      setIrmas(prev => [...prev, v]);
    }
    setPessoaInput('');
    setShowPessoaModal(false);
  }

  const removePessoa = (target, idx) => {
    if (target === 'musicos') setMusicos(prev => prev.filter((_, i) => i !== idx));
    else setIrmas(prev => prev.filter((_, i) => i !== idx));
  }

  // Palavra autocomplete
  useEffect(() => {
    if (!palavra || palavra.trim().length === 0) {
      setBibliaSuggestions([]);
      return;
    }
    const q = palavra.toLowerCase();
    const suggestions = BIBLIA.filter(b => b.toLowerCase().startsWith(q)).slice(0, 6);
    setBibliaSuggestions(suggestions);
  }, [palavra]);

  const totalGeral = () => {
    const p = parseInt(participantes || '0');
    const v = parseInt(visitas || '0');
    const m = musicos.length;
    const i = irmas.length;
    return p + v + m + i;
  }

  // Botão export
  const handleExportCSV = async () => {
    try {
      const dados = {
        setor,
        cidade,
        local,
        data,
        horaInicio,
        horaFim,
        hinos: hinos.join(';'),
        palavra,
        capitulo,
        versiculo,
        participantes,
        atendidoPor,
        musicos: musicos.join(';'),
        irmas: irmas.join(';'),
        visitas,
        total: totalGeral(),
        obs,
      };

      const cabecalho = Object.keys(dados).join(';');
      const valores = Object.values(dados).join(';');
      const csv = cabecalho + '\n' + valores;

      const path = FileSystem.documentDirectory + 'formulario.csv';
      await FileSystem.writeAsStringAsync(path, csv, { encoding: 'utf8' });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(path, { mimeType: 'text/csv' });
      } else {
        Alert.alert('Erro', 'Compartilhamento não disponível neste dispositivo.');
      }
    } catch (e) {
      console.warn('Erro ao exportar CSV', e);
      Alert.alert('Erro', 'Não foi possível exportar o CSV.');
    }
  };

  const handleExportImageModel = async () => {
    try {
      const uri = await reportRef.current.capture(); // <-- usa reportRef
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'image/jpeg' });
      } else {
        Alert.alert('Erro', 'Compartilhamento não disponível neste dispositivo.');
      }
    } catch (e) {
      console.warn('Erro ao exportar modelo', e);
      Alert.alert('Erro', 'Não foi possível exportar o modelo.');
    }
  };


  // Render helpers
  const smallTag = (text) => (
    <View style={styles.tag}><Text style={styles.tagText}>{text}</Text></View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>CONGREGAÇÃO CRISTÃ NO BRASIL</Text>
        <Text style={styles.subtitle}>DARPE - Depto de Assistência Religiosa para Evangelização</Text>

       <ViewShot ref={viewShotRef} options={{ format: 'jpg', quality: 0.9 }}>
          <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Reunião de Evangelização</Text>
            <View style={styles.pickerWrap}>
              <Picker
                selectedValue={setor}
                onValueChange={(v) => setSetor(v)}
                style={styles.picker}
              >
                <Picker.Item label="SETOR 1" value="SETOR 1" />
                <Picker.Item label="SETOR 2" value="SETOR 2" />
                <Picker.Item label="SETOR 3" value="SETOR 3" />
                <Picker.Item label="SETOR 4" value="SETOR 4" />
              </Picker>
            </View>
          </View>

          <Text style={styles.label}>Cidade</Text>
          <TextInput
            style={styles.input}
            value={cidade}
            onChangeText={setCidade}
            placeholder="Ex: Taubaté"
            onFocus={() => setFocusedField('cidade')}
          />
          {focusedField === 'cidade' && histCidades.length > 0 && cidade.length > 0 && (
            <View style={styles.suggestions}>
              {histCidades
                .filter(h => h.toLowerCase().includes(cidade.toLowerCase()))
                .slice(0, 5)
                .map((h, idx) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => {
                      setCidade(h);
                      setFocusedField(null); // fecha após selecionar
                    }}
                    style={styles.suggItem}
                  >
                    <Text>{h}</Text>
                  </TouchableOpacity>
                ))}
            </View>
          )}
          
          <Text style={styles.label}>Local</Text>
          <TextInput
            style={styles.input}
            value={local}
            onChangeText={setLocal}
            placeholder="Ex: Morada do Idoso"
            onFocus={() => setFocusedField('local')}
          />
          {focusedField === 'local' && histLocais.length > 0 && local.length > 0 && (
            <View style={styles.suggestions}>
              {histLocais
                .filter(h => h.toLowerCase().includes(local.toLowerCase()))
                .slice(0, 5)
                .map((h, idx) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => {
                      setLocal(h);
                      setFocusedField(null);
                    }}
                    style={styles.suggItem}
                  >
                    <Text>{h}</Text>
                  </TouchableOpacity>
                ))}
            </View>
          )}

          <View style={styles.row}> 
            <View style={{flex:1}}>
              <Text style={styles.label}>Data</Text>
              <TextInputMask
                type={'datetime'}
                options={{ format: 'DD/MM/YYYY' }}
                style={styles.input}
                value={data}
                onChangeText={setData}
                placeholder="DD/MM/AAAA"
              />
            </View>
            <View style={{flex:1, marginLeft:10}}>
              <Text style={styles.label}>Hora Início</Text>
              <TextInputMask
                type={'datetime'}
                options={{ format: 'HH:mm' }}
                style={styles.input}
                value={horaInicio}
                onChangeText={setHoraInicio}
                placeholder="HH:MM"
              />
            </View>
            <View style={{flex:1, marginLeft:10}}>
              <Text style={styles.label}>Hora Fim</Text>
              <TextInputMask
                type={'datetime'}
                options={{ format: 'HH:mm' }}
                style={styles.input}
                value={horaFim}
                onChangeText={setHoraFim}
                placeholder="HH:MM"
              />
            </View>
          </View>

          <Text style={styles.label}>Hinos</Text>
          <TouchableOpacity style={styles.addArea} onPress={() => setShowHinoModal(true)}>
            <Text>{hinos.length === 0 ? 'Toque para adicionar hinos' : hinos.join(' • ')}</Text>
          </TouchableOpacity>
          <View style={styles.inlineList}>
            {hinos.map((h, idx) => (
              <View key={idx} style={styles.chipRow}>
                <Text style={styles.chipText}>{h}</Text>
                <TouchableOpacity onPress={() => removeHinoAt(idx)}><Text style={styles.removeText}>✕</Text></TouchableOpacity>
              </View>
            ))}
          </View>

          <Text style={styles.label}>Palavra - Livro</Text>
          <TextInput
            style={styles.input}
            value={palavra}
            onChangeText={setPalavra}
            placeholder="Ex: Salmos"
            onFocus={() => setFocusedField('palavra')}
          />
          {focusedField === 'palavra' && bibliaSuggestions.length > 0 && (
            <View style={styles.suggestions}>
              {bibliaSuggestions.map((s, i) => (
                <TouchableOpacity
                  key={i}
                  onPress={() => {
                    setPalavra(s);
                    setFocusedField(null);
                  }}
                  style={styles.suggItem}
                >
                  <Text>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <View style={styles.row}> 
            <View style={{flex:1}}>
              <Text style={styles.label}>Capítulo</Text>
              <TextInput style={styles.input} value={capitulo} onChangeText={setCapitulo} keyboardType='numeric' />
            </View>
            <View style={{flex:1, marginLeft:10}}>
              <Text style={styles.label}>Versículo</Text>
              <TextInput style={styles.input} value={versiculo} onChangeText={setVersiculo} keyboardType='numeric' />
            </View>
          </View>
          <View style={styles.row}> 
            <View style={{flex:1, marginLeft:10}}>
              <Text style={styles.label}>Atendido por</Text>
              <TextInput
                style={styles.input}
                value={atendidoPor}
                onChangeText={setAtendidoPor}
                placeholder="Nome"
                onFocus={() => setFocusedField('atendido')}
              />
              {focusedField === 'atendido' && histAtendidos.length > 0 && atendidoPor.length > 0 && (
                <View style={styles.suggestions}>
                  {histAtendidos
                    .filter(h => h.toLowerCase().includes(atendidoPor.toLowerCase()))
                    .slice(0, 5)
                    .map((h, idx) => (
                      <TouchableOpacity
                        key={idx}
                        onPress={() => {
                          setAtendidoPor(h);
                          setFocusedField(null);
                        }}
                        style={styles.suggItem}
                      >
                        <Text>{h}</Text>
                      </TouchableOpacity>
                    ))}
                </View>
              )}
            </View>
          </View>
          <View style={styles.row}> 
            <View style={{flex:1}}>
              <Text style={styles.label}>Participantes</Text>
              <TextInput style={styles.input} value={participantes} onChangeText={setParticipantes} keyboardType='numeric' />
            </View>
          </View>

          <Text style={styles.label}>Músicos</Text>
          <TouchableOpacity style={styles.addArea} onPress={() => { setPessoaTarget('musicos'); setShowPessoaModal(true); }}>
            <Text>{musicos.length === 0 ? 'Toque para adicionar músicos' : musicos.join(', ')}</Text>
          </TouchableOpacity>
          <View style={styles.inlineList}>
            {musicos.map((m, idx) => (
              <View key={idx} style={styles.chipRow}>
                <Text style={styles.chipText}>{m}</Text>
                <TouchableOpacity onPress={() => removePessoa('musicos', idx)}><Text style={styles.removeText}>✕</Text></TouchableOpacity>
              </View>
            ))}
          </View>

          <Text style={styles.label}>Irmãs</Text>
          <TouchableOpacity style={styles.addArea} onPress={() => { setPessoaTarget('irmas'); setShowPessoaModal(true); }}>
            <Text>{irmas.length === 0 ? 'Toque para adicionar irmãs' : irmas.join(', ')}</Text>
          </TouchableOpacity>
          <View style={styles.inlineList}>
            {irmas.map((m, idx) => (
              <View key={idx} style={styles.chipRow}>
                <Text style={styles.chipText}>{m}</Text>
                <TouchableOpacity onPress={() => removePessoa('irmas', idx)}><Text style={styles.removeText}>✕</Text></TouchableOpacity>
              </View>
            ))}
          </View>

          <Text style={styles.label}>Visitas</Text>
          <TextInput style={styles.input} value={visitas} onChangeText={setVisitas} keyboardType='numeric' />

          <View style={styles.rowBetween}> 
            <Text style={styles.labelBold}>Total Geral</Text>
            <Text style={styles.totalNumber}>{totalGeral()}</Text>
          </View>

          <Text style={styles.label}>Obs</Text>
          <TextInput style={[styles.input, {height:90}]} value={obs} onChangeText={setObs} multiline />

          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.btnSecondary} onPress={saveDraft}>
              <Text style={styles.btnTextDark}>Salvar Rascunho</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnDanger} onPress={clearAll}>
              <Text style={styles.btnTextDark}>Limpar</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.btnPrimary} onPress={handleExportCSV}>
            <Text style={styles.btnText}>Exportar CSV</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.btnPrimary} onPress={handleExportImageModel}>
            <Text style={styles.btnText}>Exportar Modelo Impresso</Text>
          </TouchableOpacity>

          </View>
        </ViewShot>
        {/* Hino Modal */}
        <Modal visible={showHinoModal} transparent animationType='slide'>
          <View style={styles.modalBackdrop}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>Adicionar Hino</Text>
              <TextInput style={styles.input} value={hinoInput} onChangeText={setHinoInput} placeholder='Número do hino' keyboardType='numeric' />
              <View style={styles.actionsRow}>
                <TouchableOpacity style={styles.btnSecondary} onPress={() => { setShowHinoModal(false); setHinoInput(''); }}><Text>Cancelar</Text></TouchableOpacity>
                <TouchableOpacity style={styles.btnPrimarySmall} onPress={addHino}><Text style={styles.btnTextSmall}>Adicionar</Text></TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Pessoa Modal (músicos / irmas) */}
        <Modal visible={showPessoaModal} transparent animationType='slide'>
          <View style={styles.modalBackdrop}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>{pessoaTarget === 'musicos' ? 'Adicionar Músico' : 'Adicionar Irmã'}</Text>
              <TextInput style={styles.input} value={pessoaInput} onChangeText={setPessoaInput} placeholder='Nome' />
              {pessoaTarget === 'musicos' && histMusicos.length > 0 && (
                <View style={styles.suggestions}>
                  <Text style={{fontWeight:'700'}}>Sugestões</Text>
                  {histMusicos.slice(0,6).map((h, idx) => (
                    <TouchableOpacity key={idx} onPress={() => setPessoaInput(h)} style={styles.suggItem}><Text>{h}</Text></TouchableOpacity>
                  ))}
                </View>
              )}
              <View style={styles.actionsRow}>
                <TouchableOpacity style={styles.btnSecondary} onPress={() => { setShowPessoaModal(false); setPessoaInput(''); }}><Text>Cancelar</Text></TouchableOpacity>
                <TouchableOpacity style={styles.btnPrimarySmall} onPress={addPessoa}><Text style={styles.btnTextSmall}>Adicionar</Text></TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* --- PRÉVIA DO MODELO (a imagem será gerada daqui) --- */}
        <View style={{ marginTop: 24 }}>
          <Text style={{ textAlign: 'center', color: '#666', marginBottom: 8 }}>
            Prévia do modelo impresso (esta área vira a imagem compartilhada)
          </Text>

          <ViewShot
            ref={reportRef}
            options={{ format: 'jpg', quality: 0.95, result: 'tmpfile' }}
          >
            <View style={styles.reportPage}>
              {/* Cabeçalho */}
              <Text style={styles.reportH1}>CONGREGAÇÃO CRISTÃ NO BRASIL</Text>
              <Text style={styles.reportH2}>DARPE - Depto de Assistência Religiosa para Evangelização</Text>
              <View style={styles.reportDivider} />
              <Text style={styles.reportH3}>Reunião de Evangelização - {setor}</Text>

              {/* Linhas/Quadros */}
              <View style={styles.rRow}>
                <View style={[styles.rCellLabel]}><Text style={styles.rLabel}>Cidade</Text></View>
                <View style={[styles.rCell]}><Text>{cidade}</Text></View>
                <View style={[styles.rCellLabel]}><Text style={styles.rLabel}>Local</Text></View>
                <View style={[styles.rCell]}><Text>{local}</Text></View>
              </View>

              <View style={styles.rRow}>
                <View style={[styles.rCellLabel]}><Text style={styles.rLabel}>Data</Text></View>
                <View style={[styles.rCell]}><Text>{data}</Text></View>
                <View style={[styles.rCellLabel]}><Text style={styles.rLabel}>Horário</Text></View>
                <View style={[styles.rCell]}><Text>{horaInicio} - {horaFim}</Text></View>
              </View>

              <View style={styles.rRow}>
                <View style={styles.rCellLabel}><Text style={styles.rLabel}>Hinos</Text></View>
                <View style={styles.rCellSpan3}><Text>{hinos.join('; ')}</Text></View>
              </View>

              <View style={styles.rRow}>
                <View style={styles.rCellLabel}><Text style={styles.rLabel}>Palavra</Text></View>
                <View style={styles.rCellSpan3}><Text>{palavra} {capitulo}:{versiculo}</Text></View>
              </View>

              <View style={styles.rRow}>
                <View style={[styles.rCellLabel]}><Text style={styles.rLabel}>Participantes</Text></View>
                <View style={[styles.rCell]}><Text>{participantes}</Text></View>
                <View style={[styles.rCellLabel]}><Text style={styles.rLabel}>Atendido por</Text></View>
                <View style={[styles.rCell]}><Text>{atendidoPor}</Text></View>
              </View>

              <View style={styles.rRow}>
                <View style={[styles.rCellLabel]}><Text style={styles.rLabel}>Músicos</Text></View>
                <View style={[styles.rCell]}><Text>{musicos.join('; ')}</Text></View>
                <View style={[styles.rCellLabel]}><Text style={styles.rLabel}>Irmãs</Text></View>
                <View style={[styles.rCell]}><Text>{irmas.join('; ')}</Text></View>
              </View>

              <View style={styles.rRow}>
                <View style={[styles.rCellLabel]}><Text style={styles.rLabel}>Visitas</Text></View>
                <View style={[styles.rCell]}><Text>{visitas}</Text></View>
                <View style={[styles.rCellLabel]}><Text style={styles.rLabel}>Total Geral</Text></View>
                <View style={[styles.rCell]}><Text>{totalGeral()}</Text></View>
              </View>

              <View style={styles.rRow}>
                <View style={styles.rCellLabel}><Text style={styles.rLabel}>Observações</Text></View>
                <View style={[styles.rCellSpan3, { minHeight: 72 }]}><Text>{obs}</Text></View>
              </View>
            </View>
          </ViewShot>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex:1, backgroundColor:'#f5f5f5' },
  scroll: { padding:16, paddingBottom:40 },
  title: { fontSize:20, fontWeight:'700', textAlign:'center', marginBottom:4 },
  subtitle: { fontSize:12, textAlign:'center', marginBottom:12, color:'#333' },
  card: { backgroundColor:'#fff', padding:12, borderRadius:8, shadowColor:'#000', shadowOpacity:0.06, elevation:2 },
  sectionTitle: { fontSize:16, fontWeight:'700' },
  pickerWrap: { width:140, borderWidth:1, borderColor:'#ddd', borderRadius:6, overflow:'hidden' },
  picker: { height:40 },
  label: { marginTop:10, fontWeight:'600' },
  labelBold: { marginTop:10, fontWeight:'700', fontSize:16 },
  input: { borderWidth:1, borderColor:'#ddd', borderRadius:6, padding:10, marginTop:6, fontSize:16, backgroundColor:'#fff' },
  addArea: { borderWidth:1, borderColor:'#ddd', borderRadius:6, padding:12, marginTop:6, backgroundColor:'#fafafa' },
  inlineList: { flexDirection:'row', flexWrap:'wrap', marginTop:8 },
  chipRow: { flexDirection:'row', alignItems:'center', backgroundColor:'#eef', padding:6, marginRight:8, marginTop:6, borderRadius:6 },
  chipText: { marginRight:6 },
  removeText: { color:'#900', fontWeight:'700' },
  actionsRow: { flexDirection:'row', justifyContent:'space-between', marginTop:12 },
  btnPrimary: { backgroundColor:'#2e7d32', padding:14, borderRadius:8, alignItems:'center', marginTop:12 },
  btnPrimarySmall: { backgroundColor:'#2e7d32', padding:10, borderRadius:6, alignItems:'center' },
  btnSecondary: { backgroundColor:'#eee', padding:12, borderRadius:8, alignItems:'center', flex:1, marginRight:8 },
  btnDanger: { backgroundColor:'#ffcccc', padding:12, borderRadius:8, alignItems:'center', flex:1 },
  btnText: { color:'#fff', fontWeight:'700' },
  btnTextDark: { color:'#000', fontWeight:'700' },
  btnTextSmall: { color:'#fff', fontWeight:'700' },
  tag: { backgroundColor:'#ddd', padding:4, borderRadius:6, marginRight:6 },
  tagText: { fontSize:12 },
  row: { flexDirection:'row', marginTop:8 },
  rowBetween: { flexDirection:'row', justifyContent:'space-between', alignItems:'center' },
  suggestions: { backgroundColor:'#fff', borderWidth:1, borderColor:'#eee', marginTop:6, borderRadius:6 },
  suggItem: { padding:8, borderBottomWidth:1, borderBottomColor:'#f2f2f2' },
  totalNumber: { fontSize:20, fontWeight:'700' },
  modalBackdrop: { flex:1, backgroundColor:'rgba(0,0,0,0.4)', justifyContent:'center', alignItems:'center' },
  modalBox: { width: (Platform.OS === 'web' ? 520 : '90%'), backgroundColor:'#fff', padding:16, borderRadius:8 },
  modalTitle: { fontSize:16, fontWeight:'700', marginBottom:8 },

  reportPage: {
    backgroundColor: '#fff',
    padding: 16,
    borderWidth: 1,
    borderColor: '#000',
    width: '100%',
  },
  reportH1: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  reportH2: { fontSize: 12, textAlign: 'center', marginTop: 2 },
  reportH3: { fontSize: 14, fontWeight: '700', textAlign: 'center', marginTop: 8 },
  reportDivider: { height: 1, backgroundColor: '#000', marginVertical: 8 },

  // --- Tabela do relatório ---
  rRow: { flexDirection: 'row', width: '100%' },

  rCellLabel: {
    width: '25%',            
    borderWidth: 1,
    borderColor: '#000',
    padding: 6,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
  },

  rCell: {
    width: '25%',            
    borderWidth: 1,
    borderColor: '#000',
    padding: 6,
    justifyContent: 'center',
  },

  rCellSpan3: {
    width: '75%',            
    borderWidth: 1,
    borderColor: '#000',
    padding: 6,
    justifyContent: 'center',
  },

});
