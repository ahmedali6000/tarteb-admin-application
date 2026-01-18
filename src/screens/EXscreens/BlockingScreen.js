import { StyleSheet, Text, View ,Image ,Linking , Platform , TouchableOpacity, Dimensions} from 'react-native'
import React from 'react'
import { useTranslation } from 'react-i18next';
import { AppStoreLink, googlePlayLink, onelink, textColor } from '../../utils/app';
import Gtyles from '../../styles/Gstyle';
import AppButton from '../../components/auth/Button';
import { useDispatch, useSelector } from 'react-redux';
import { UPGRADE } from '../../redux/actions/ActionTypes';


export default function BlockingScreen() {
  const {t,i18n} = useTranslation();
  
 
  return (
    <View style={styles.container}>
      <View style={styles.wrapper}>
        <Image style={styles.img} source={require('./../../../assets/images/blocked.png')} />
        <View>
          <Text style={styles.title}>
            {t('blocked.title')}
          </Text>
          <Text style={styles.des}>
            {t('blocked.des')}
          </Text>
        </View>
      
        <AppButton title={t('blocked.btn')} primary={true} style={[Gtyles.button,Gtyles.primaryButton,{marginVertical: 15,width:Dimensions.get('window').width * 0.7,backgroundColor:'green'}]} textStyle={{fontSize:18}} onPressP={() => Linking.openURL(`tel:01011342969`)} /> 

        
      
      </View>
    
    </View>
  )
}

const styles = StyleSheet.create({
  container:{
    flex:1,
    justifyContent:'center',
    alignItems:'center'
  },
  wrapper:{
    paddingHorizontal:'5%',
    height:'70%',
    // backgroundColor:'#ddd',
    flexDirection:'column',
    justifyContent:'space-evenly',
    alignItems:'center'
  },  
  title:{
    fontSize:19,
    fontFamily:'Tajawal-Bold',
    color:textColor,
    textAlign:'center'
  },
  des:{
    fontSize:16,
    fontFamily:'Tajawal-Regular',
    color:textColor,
    lineHeight:22,
    marginTop:15,
    textAlign:'center'
  },
  img:{
    width:140,
    height:140
  },
  not_now:{
    fontSize:19,
    fontFamily:'Tajawal-Bold',
    color:'#7a7a7a',
    textAlign:'center'
  }
})