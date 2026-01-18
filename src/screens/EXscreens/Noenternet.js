import { StyleSheet, Text, View ,Image, Dimensions} from 'react-native'
import React from 'react'
  

export default function Noenternet() {
 
  return (
    <View style={styles.container}>
      <View style={styles.wrapper}>
        <Image style={styles.img} source={require('./../../../assets/images/no-wifi.png')} />
        <View style={{paddingHorizontal:20}}>
          <Text style={styles.title}>
           لا يتوفر اتصال بالانترنت
          </Text>
          <Text style={styles.des}>
           لا يوجد اي اتصال بالانترنت .. افحص الاتصال في هاتفك او باقتك
          </Text>
        </View>
        {/* <AppButton title={t('internet.no.btn')} primary={true} style={[{marginVertical: 15,width:Dimensions.get('window').width * 0.7}]} textStyle={{fontSize:18}} onPressP={() => RNRestart.Restart()} />  */}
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
    // justifyContent:'ce'
    height:'60%',
    // backgroundColor:'#ddd',
    flexDirection:'column',
    justifyContent:'space-evenly',
    alignItems:'center'
  },  
  title:{
    fontSize:24,
    fontWeight:'bold',
    color:'#1c3879',
    marginBottom:8,
    textAlign:'center'
  },
  des:{
    fontSize:18,
    fontWeight: '200',
    color:'black',
    textAlign:'center'
  },
  img:{
    
    width:160,
    height:160
  }
})